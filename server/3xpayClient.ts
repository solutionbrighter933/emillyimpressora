const THREEXPAY_BASE_URL = 'https://gateway.3xpay.co';

interface ThreeXPayCashInResponse {
  status: string;
  payment: {
    status: string;
    transaction_id: string;
    payment_code: string;
    link: string;
    total: number;
  };
  transaction_id: string;
}

interface ThreeXPayWebhookPayload {
  transactionId: string;
  transactionStatus: string;
  transactionType: string;
  value: string;
  externalId: string;
  e2e_id: string;
  debtorAccount?: {
    name: string;
    document: string;
    accountType: string;
  };
}

function getApiCredentials(): { apiKey: string; apiSecret: string } {
  const apiKey = process.env.THREEXPAY_API_KEY;
  const apiSecret = process.env.THREEXPAY_API_SECRET;
  
  if (!apiKey || !apiSecret) {
    throw new Error('THREEXPAY_API_KEY or THREEXPAY_API_SECRET environment variables are not set');
  }
  
  return { apiKey, apiSecret };
}

export async function create3XPayPixPayment(data: {
  amountInCents: number;
  customerName: string;
  customerDocument?: string;
  externalId: string;
  callbackUrl: string;
  customMessage?: string;
}): Promise<{
  success: boolean;
  data?: {
    id: string;
    pixCode: string;
    amount: number;
    status: string;
    link?: string;
  };
  error?: string;
}> {
  try {
    const { apiKey, apiSecret } = getApiCredentials();
    
    const amountInReais = data.amountInCents / 100;
    
    const requestBody: Record<string, any> = {
      transaction: {
        amount: amountInReais,
        callback_url: data.callbackUrl,
        external_id: data.externalId,
        expiration: 3600,
        custom_message: data.customMessage || 'Pagamento iDPRT MT610',
      },
    };
    
    if (data.customerName && data.customerDocument) {
      requestBody.transaction.debtor = {
        name: data.customerName,
        document: data.customerDocument.replace(/\D/g, ''),
      };
    }

    console.log('3X Pay request:', JSON.stringify(requestBody, null, 2));

    const response = await fetch(`${THREEXPAY_BASE_URL}/transaction/cash-in`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'api_key': apiKey,
        'api_secret': apiSecret,
      },
      body: JSON.stringify(requestBody),
    });

    const responseText = await response.text();
    console.log('3X Pay response status:', response.status);
    console.log('3X Pay response:', responseText);

    if (!response.ok) {
      console.error('3X Pay API error:', response.status, responseText);
      return {
        success: false,
        error: `3X Pay API error: ${response.status} - ${responseText}`,
      };
    }

    const result = JSON.parse(responseText) as ThreeXPayCashInResponse;
    
    const transactionId = result.transaction_id || result.payment?.transaction_id || '';
    
    return {
      success: true,
      data: {
        id: transactionId,
        pixCode: result.payment?.payment_code || '',
        amount: data.amountInCents,
        status: result.status || 'PENDING',
        link: result.payment?.link,
      },
    };
  } catch (error: any) {
    console.error('3X Pay request error:', error);
    return {
      success: false,
      error: error.message,
    };
  }
}

export function parse3XPayWebhook(payload: any): {
  transactionId: string;
  status: string;
  amount: number;
  externalId: string;
  customerName?: string;
  customerDocument?: string;
} {
  const transactionId = payload.transactionId || payload.transaction_id || '';
  const status = payload.transactionStatus || payload.status || 'PENDING';
  const valueStr = payload.value || '0';
  const amountInCents = Math.round(parseFloat(valueStr) * 100);
  const externalId = payload.externalId || payload.external_id || '';
  
  const customerName = payload.debtorAccount?.name || payload.debtor?.name;
  const customerDocument = payload.debtorAccount?.document || payload.debtor?.document;
  
  return {
    transactionId,
    status,
    amount: amountInCents,
    externalId,
    customerName,
    customerDocument,
  };
}

export function map3XPayStatus(status: string): 'pending' | 'completed' | 'expired' | 'cancelled' {
  switch (status.toUpperCase()) {
    case 'PAID':
    case 'COMPLETED':
    case 'APPROVED':
      return 'completed';
    case 'CANCELLED':
    case 'CANCELED':
    case 'REFUNDED':
      return 'cancelled';
    case 'EXPIRED':
      return 'expired';
    case 'PENDING':
    case 'PROCESSING':
    default:
      return 'pending';
  }
}
