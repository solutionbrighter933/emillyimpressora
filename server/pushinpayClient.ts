const PUSHINPAY_BASE_URL = 'https://api.pushinpay.com.br/api';

interface PushinPayCreateResponse {
  id: string;
  qr_code: string;
  status: 'created' | 'paid' | 'canceled' | 'expired';
  value: number;
  webhook_url: string | null;
  qr_code_base64: string;
  webhook: any;
  split_rules: any[];
  end_to_end_id: string | null;
  payer_name: string | null;
  payer_national_registration: string | null;
}

interface PushinPayStatusResponse {
  id: string;
  qr_code: string;
  status: 'created' | 'paid' | 'canceled' | 'expired';
  value: number;
  webhook_url: string | null;
  qr_code_base64: string;
  webhook: any;
  split_rules: any[];
  end_to_end_id: string | null;
  payer_name: string | null;
  payer_national_registration: string | null;
}

function getApiKey(): string {
  const apiKey = process.env.PUSHINPAY_API_KEY;
  if (!apiKey) {
    throw new Error('PUSHINPAY_API_KEY environment variable is not set');
  }
  return apiKey;
}

export async function createPushinPayPixPayment(data: {
  amountInCents: number;
  customerName: string;
  customerEmail: string;
  customerDocument: string;
  customerPhone?: string;
  productTitle: string;
  webhookUrl?: string;
}): Promise<{
  success: boolean;
  data?: {
    id: string;
    pixCode: string;
    qrCodeBase64: string;
    amount: number;
    status: string;
  };
  error?: string;
}> {
  try {
    const apiKey = getApiKey();
    
    const requestBody = {
      value: data.amountInCents,
      webhook_url: data.webhookUrl || undefined,
    };

    console.log('=== PUSHINPAY CREATE PIX ===');
    console.log('Amount (cents):', data.amountInCents);
    console.log('Customer:', data.customerName, data.customerEmail);

    const response = await fetch(`${PUSHINPAY_BASE_URL}/pix/cashIn`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify(requestBody),
    });

    const responseText = await response.text();
    console.log('PushinPay response status:', response.status);
    console.log('PushinPay response:', responseText);

    if (!response.ok) {
      console.error('PushinPay API error:', response.status, responseText);
      return {
        success: false,
        error: `PushinPay API error: ${response.status} - ${responseText}`,
      };
    }

    const result = JSON.parse(responseText) as PushinPayCreateResponse;
    
    return {
      success: true,
      data: {
        id: result.id,
        pixCode: result.qr_code,
        qrCodeBase64: result.qr_code_base64,
        amount: result.value,
        status: result.status,
      },
    };
  } catch (error: any) {
    console.error('PushinPay request error:', error);
    return {
      success: false,
      error: error.message,
    };
  }
}

export async function getPushinPayPixStatus(transactionId: string): Promise<{
  success: boolean;
  data?: {
    id: string;
    status: string;
    amount: number;
    paidAt: string | null;
    payerName: string | null;
    payerDocument: string | null;
  };
  error?: string;
}> {
  try {
    const apiKey = getApiKey();
    
    const response = await fetch(`${PUSHINPAY_BASE_URL}/pix/cashIn/${transactionId}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('PushinPay status check error:', response.status, errorText);
      return {
        success: false,
        error: `PushinPay API error: ${response.status}`,
      };
    }

    const result = await response.json() as PushinPayStatusResponse;
    
    return {
      success: true,
      data: {
        id: result.id,
        status: result.status,
        amount: result.value,
        paidAt: result.status === 'paid' ? new Date().toISOString() : null,
        payerName: result.payer_name,
        payerDocument: result.payer_national_registration,
      },
    };
  } catch (error: any) {
    console.error('PushinPay status request error:', error);
    return {
      success: false,
      error: error.message,
    };
  }
}

export function mapPushinPayStatus(status: string): 'pending' | 'completed' | 'expired' | 'cancelled' {
  switch (status.toLowerCase()) {
    case 'paid':
      return 'completed';
    case 'canceled':
    case 'cancelled':
      return 'cancelled';
    case 'expired':
      return 'expired';
    case 'created':
    case 'pending':
    default:
      return 'pending';
  }
}
