const SYNCPAY_BASE_URL = process.env.SYNCPAY_BASE_URL || 'https://api.syncpayments.com.br';

interface SyncPayAuthResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  expires_at: string;
}

interface SyncPayCashInRequest {
  amount: number;
  description?: string;
  webhook_url?: string;
  client?: {
    name: string;
    cpf: string;
    email: string;
    phone: string;
  };
}

interface SyncPayCashInResponse {
  message: string;
  pix_code: string;
  identifier: string;
}

interface SyncPayTransactionResponse {
  data: {
    reference_id: string;
    currency: string;
    amount: number;
    transaction_date: string;
    status: 'pending' | 'completed' | 'failed' | 'refunded' | 'med';
    description: string | null;
    pix_code: string | null;
  };
}

let cachedToken: string | null = null;
let tokenExpiresAt: Date | null = null;

function getCredentials(): { clientId: string; clientSecret: string } {
  const clientId = process.env.SYNCPAY_CLIENT_ID;
  const clientSecret = process.env.SYNCPAY_CLIENT_SECRET;
  
  if (!clientId || !clientSecret) {
    throw new Error('SYNCPAY_CLIENT_ID and SYNCPAY_CLIENT_SECRET must be set');
  }
  
  return { clientId, clientSecret };
}

async function getAuthToken(): Promise<string> {
  if (cachedToken && tokenExpiresAt && new Date() < tokenExpiresAt) {
    return cachedToken;
  }

  const { clientId, clientSecret } = getCredentials();

  console.log('Generating new Sync Pay auth token...');
  
  const response = await fetch(`${SYNCPAY_BASE_URL}/api/partner/v1/auth-token`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      client_id: clientId,
      client_secret: clientSecret,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error('Sync Pay auth error:', response.status, errorText);
    throw new Error(`Sync Pay auth failed: ${response.status}`);
  }

  const data: SyncPayAuthResponse = await response.json();
  
  cachedToken = data.access_token;
  tokenExpiresAt = new Date(Date.now() + (data.expires_in - 60) * 1000);
  
  console.log('Sync Pay auth token generated, expires at:', tokenExpiresAt);
  
  return data.access_token;
}

function generateValidCPF(): string {
  const randomDigit = () => Math.floor(Math.random() * 10);
  const digits = Array.from({ length: 9 }, randomDigit);
  
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    sum += digits[i] * (10 - i);
  }
  let firstVerifier = 11 - (sum % 11);
  if (firstVerifier >= 10) firstVerifier = 0;
  digits.push(firstVerifier);
  
  sum = 0;
  for (let i = 0; i < 10; i++) {
    sum += digits[i] * (11 - i);
  }
  let secondVerifier = 11 - (sum % 11);
  if (secondVerifier >= 10) secondVerifier = 0;
  digits.push(secondVerifier);
  
  return digits.join('');
}

export async function createSyncPayPixPayment(data: {
  amountInCents: number;
  customerName?: string;
  customerEmail?: string;
  customerDocument?: string;
  customerPhone?: string;
  productTitle?: string;
}): Promise<{
  success: boolean;
  data?: {
    id: string;
    pixCode: string;
    amount: number;
    status: string;
  };
  error?: string;
}> {
  try {
    const token = await getAuthToken();
    
    const amountInReais = data.amountInCents / 100;
    
    let cleanDocument = data.customerDocument?.replace(/\D/g, '') || '';
    if (!cleanDocument || cleanDocument === '00000000000' || cleanDocument.length < 11) {
      cleanDocument = generateValidCPF();
    }
    
    const requestBody: SyncPayCashInRequest = {
      amount: amountInReais,
      description: data.productTitle || 'Impressora Térmica Portátil iDPRT MT610',
      client: {
        name: data.customerName || 'Cliente',
        cpf: cleanDocument,
        email: data.customerEmail || 'cliente@email.com',
        phone: (data.customerPhone || '11999999999').replace(/\D/g, ''),
      },
    };

    console.log('Sync Pay CashIn request:', JSON.stringify(requestBody, null, 2));

    const response = await fetch(`${SYNCPAY_BASE_URL}/api/partner/v1/cash-in`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Authorization': `Bearer ${token}`,
      },
      body: JSON.stringify(requestBody),
    });

    const responseText = await response.text();
    console.log('Sync Pay CashIn response status:', response.status);
    console.log('Sync Pay CashIn response:', responseText);

    if (!response.ok) {
      console.error('Sync Pay CashIn error:', response.status, responseText);
      return {
        success: false,
        error: `Sync Pay error: ${response.status} - ${responseText}`,
      };
    }

    const result: SyncPayCashInResponse = JSON.parse(responseText);
    
    return {
      success: true,
      data: {
        id: result.identifier,
        pixCode: result.pix_code,
        amount: data.amountInCents,
        status: 'pending',
      },
    };
  } catch (error: any) {
    console.error('Sync Pay CashIn request error:', error);
    return {
      success: false,
      error: error.message,
    };
  }
}

export async function getSyncPayPixStatus(transactionId: string): Promise<{
  success: boolean;
  data?: {
    id: string;
    status: string;
    amount: number;
    paidAt: string | null;
  };
  error?: string;
}> {
  try {
    const token = await getAuthToken();
    
    const response = await fetch(`${SYNCPAY_BASE_URL}/api/partner/v1/transaction/${transactionId}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/json',
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Sync Pay status check error:', response.status, errorText);
      return {
        success: false,
        error: `Sync Pay error: ${response.status}`,
      };
    }

    const result: SyncPayTransactionResponse = await response.json();
    
    return {
      success: true,
      data: {
        id: result.data.reference_id,
        status: result.data.status,
        amount: Math.round(result.data.amount * 100),
        paidAt: result.data.transaction_date,
      },
    };
  } catch (error: any) {
    console.error('Sync Pay status request error:', error);
    return {
      success: false,
      error: error.message,
    };
  }
}

export function mapSyncPayStatus(status: string): 'pending' | 'completed' | 'expired' | 'cancelled' {
  switch (status.toLowerCase()) {
    case 'completed':
      return 'completed';
    case 'failed':
    case 'refunded':
    case 'med':
      return 'cancelled';
    case 'pending':
    default:
      return 'pending';
  }
}
