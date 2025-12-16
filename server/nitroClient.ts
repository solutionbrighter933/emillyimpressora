const NITRO_BASE_URL = 'https://api.nitropagamentos.com/api/public/v1';

interface NitroCustomer {
  name: string;
  email: string;
  phone_number: string;
  document_number: string;
  zipcode?: string;
}

interface NitroCreateRequest {
  amount: number;
  payment_method: 'pix' | 'credit_card' | 'billet';
  customer: NitroCustomer;
  offer_hash?: string;
}

interface NitroTransactionResponse {
  success: boolean;
  data: {
    hash: string;
    amount: number;
    status: string;
    payment_method: string;
    pix?: {
      qr_code: string;
      qr_code_url?: string;
      expiration_date?: string;
    };
    created_at: string;
    updated_at: string;
    paid_at?: string;
  };
  message?: string;
}

interface NitroStatusResponse {
  success: boolean;
  data: {
    hash: string;
    amount: number;
    status: string;
    payment_method: string;
    paid_at: string | null;
    created_at: string;
    updated_at: string;
  };
  message?: string;
}

function getApiToken(): string {
  const apiToken = process.env.NITRO_API_KEY;
  if (!apiToken) {
    throw new Error('NITRO_API_KEY environment variable is not set');
  }
  return apiToken;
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

export async function createNitroPixPayment(data: {
  amountInCents: number;
  customerName: string;
  customerEmail: string;
  customerDocument: string;
  customerPhone?: string;
  productTitle: string;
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
    const apiToken = getApiToken();
    
    let cleanDocument = data.customerDocument?.replace(/\D/g, '') || '';
    if (!cleanDocument || cleanDocument === '00000000000' || cleanDocument.length < 11) {
      cleanDocument = generateValidCPF();
    }
    
    const cleanPhone = data.customerPhone?.replace(/\D/g, '') || '11999999999';
    
    const requestBody: NitroCreateRequest = {
      amount: data.amountInCents,
      payment_method: 'pix',
      customer: {
        name: data.customerName || 'Cliente',
        email: data.customerEmail || 'cliente@email.com',
        phone_number: cleanPhone,
        document_number: cleanDocument,
      },
    };

    console.log('Nitro request:', JSON.stringify(requestBody, null, 2));

    const response = await fetch(`${NITRO_BASE_URL}/transactions?api_token=${apiToken}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(requestBody),
    });

    const responseText = await response.text();
    console.log('Nitro response status:', response.status);
    console.log('Nitro response:', responseText);

    if (!response.ok) {
      console.error('Nitro API error:', response.status, responseText);
      return {
        success: false,
        error: `Nitro API error: ${response.status} - ${responseText}`,
      };
    }

    const result = JSON.parse(responseText) as NitroTransactionResponse;
    
    if (!result.success || !result.data) {
      return {
        success: false,
        error: result.message || 'Unknown Nitro error',
      };
    }
    
    const pixCode = result.data.pix?.qr_code || '';
    
    return {
      success: true,
      data: {
        id: result.data.hash,
        pixCode: pixCode,
        amount: result.data.amount,
        status: result.data.status,
      },
    };
  } catch (error: any) {
    console.error('Nitro request error:', error);
    return {
      success: false,
      error: error.message,
    };
  }
}

export async function getNitroPixStatus(transactionHash: string): Promise<{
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
    const apiToken = getApiToken();
    
    const response = await fetch(`${NITRO_BASE_URL}/transactions/${transactionHash}?api_token=${apiToken}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Nitro status check error:', response.status, errorText);
      return {
        success: false,
        error: `Nitro API error: ${response.status}`,
      };
    }

    const result = await response.json() as NitroStatusResponse;
    
    if (!result.success || !result.data) {
      return {
        success: false,
        error: result.message || 'Unknown Nitro error',
      };
    }
    
    return {
      success: true,
      data: {
        id: result.data.hash,
        status: result.data.status,
        amount: result.data.amount,
        paidAt: result.data.paid_at,
      },
    };
  } catch (error: any) {
    console.error('Nitro status request error:', error);
    return {
      success: false,
      error: error.message,
    };
  }
}

export function mapNitroStatus(status: string): 'pending' | 'completed' | 'expired' | 'cancelled' {
  switch (status.toLowerCase()) {
    case 'paid':
    case 'approved':
    case 'completed':
      return 'completed';
    case 'refused':
    case 'refunded':
    case 'canceled':
    case 'cancelled':
    case 'chargedback':
      return 'cancelled';
    case 'expired':
      return 'expired';
    case 'pending':
    case 'processing':
    case 'waiting':
    case 'waiting_payment':
    default:
      return 'pending';
  }
}
