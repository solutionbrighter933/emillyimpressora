const SUNIZE_BASE_URL = 'https://api.sunize.com.br/v1';

interface SunizeTransactionRequest {
  amount: number;
  payment_method: 'PIX';
  external_id?: string;
  customer: {
    name: string;
    email: string;
    phone: string;
    document: string;
    address: {
      cep: string;
      city: string;
      state: string;
      number: string;
      street: string;
      complement: string;
      neighborhood: string;
    };
  };
}

interface SunizeTransactionResponse {
  id: string;
  external_id: string | null;
  status: 'AUTHORIZED' | 'PENDING' | 'CHARGEBACK' | 'FAILED' | 'IN_DISPUTE';
  amount: number;
  payment_method: string;
  customer: {
    name: string;
    email: string;
    phone: string;
    document: string;
    address: {
      cep: string;
      city: string;
      state: string;
      number: string;
      street: string;
      complement: string;
      neighborhood: string;
    };
  };
  pix?: {
    payload: string;
    qrcode?: string;
  };
  created_at: string;
  hasError?: boolean;
  error?: string;
}

interface SunizeStatusResponse {
  id: string;
  external_id: string | null;
  status: 'AUTHORIZED' | 'PENDING' | 'CHARGEBACK' | 'FAILED' | 'IN_DISPUTE';
  amount: number;
  payment_method: string;
  customer: {
    name: string;
    email: string;
    phone: string;
    document: string;
  };
  created_at: string;
}

function getCredentials(): { clientKey: string; clientSecret: string } {
  const clientKey = process.env.SUNIZE_CLIENT_KEY;
  const clientSecret = process.env.SUNIZE_CLIENT_SECRET;
  
  if (!clientKey || !clientSecret) {
    throw new Error('SUNIZE_CLIENT_KEY and SUNIZE_CLIENT_SECRET must be set');
  }
  
  return { clientKey, clientSecret };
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

function generateExternalId(): string {
  return `PIX_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
}

export async function createSunizePixPayment(data: {
  amountInCents: number;
  customerName?: string;
  customerEmail?: string;
  customerDocument?: string;
  customerPhone?: string;
  productTitle?: string;
  clientIp?: string;
  address?: {
    cep?: string;
    cidade?: string;
    estado?: string;
    numero?: string;
    rua?: string;
    complemento?: string;
    bairro?: string;
  };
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
    const { clientKey, clientSecret } = getCredentials();
    
    const amountInReais = data.amountInCents / 100;
    
    let cleanDocument = data.customerDocument?.replace(/\D/g, '') || '';
    if (!cleanDocument || cleanDocument === '00000000000' || cleanDocument.length < 11) {
      cleanDocument = generateValidCPF();
    }
    
    const externalId = generateExternalId();
    
    const requestBody: SunizeTransactionRequest = {
      amount: amountInReais,
      payment_method: 'PIX',
      external_id: externalId,
      customer: {
        name: data.customerName || 'Cliente',
        email: data.customerEmail || 'cliente@email.com',
        phone: (data.customerPhone || '11999999999').replace(/\D/g, ''),
        document: cleanDocument,
        address: {
          cep: data.address?.cep?.replace(/\D/g, '') || '01310100',
          city: data.address?.cidade || 'Sao Paulo',
          state: data.address?.estado || 'SP',
          number: data.address?.numero || '100',
          street: data.address?.rua || 'Avenida Paulista',
          complement: data.address?.complemento || '',
          neighborhood: data.address?.bairro || 'Centro',
        },
      },
    };

    console.log('Sunize transaction request:', JSON.stringify(requestBody, null, 2));

    const response = await fetch(`${SUNIZE_BASE_URL}/transactions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Authorization': `Bearer ${clientSecret}`,
      },
      body: JSON.stringify(requestBody),
    });

    const responseText = await response.text();
    console.log('Sunize transaction response status:', response.status);
    console.log('Sunize transaction response:', responseText);

    if (!response.ok) {
      console.error('Sunize transaction error:', response.status, responseText);
      return {
        success: false,
        error: `Sunize error: ${response.status} - ${responseText}`,
      };
    }

    const result: SunizeTransactionResponse = JSON.parse(responseText);
    
    if (result.hasError) {
      return {
        success: false,
        error: result.error || 'Sunize returned hasError: true',
      };
    }
    
    if (!result.pix?.payload) {
      return {
        success: false,
        error: 'Sunize did not return PIX payload',
      };
    }
    
    return {
      success: true,
      data: {
        id: result.id,
        pixCode: result.pix.payload,
        amount: data.amountInCents,
        status: result.status.toLowerCase(),
      },
    };
  } catch (error: any) {
    console.error('Sunize transaction request error:', error);
    return {
      success: false,
      error: error.message,
    };
  }
}

export async function getSunizePixStatus(transactionId: string): Promise<{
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
    const { clientKey, clientSecret } = getCredentials();
    
    const response = await fetch(`${SUNIZE_BASE_URL}/transactions/${transactionId}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Authorization': `Bearer ${clientSecret}`,
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Sunize status check error:', response.status, errorText);
      return {
        success: false,
        error: `Sunize error: ${response.status}`,
      };
    }

    const result: SunizeStatusResponse = await response.json();
    
    return {
      success: true,
      data: {
        id: result.id,
        status: result.status,
        amount: Math.round(result.amount * 100),
        paidAt: result.created_at,
      },
    };
  } catch (error: any) {
    console.error('Sunize status request error:', error);
    return {
      success: false,
      error: error.message,
    };
  }
}

export function mapSunizeStatus(status: string): 'pending' | 'completed' | 'expired' | 'cancelled' {
  switch (status.toUpperCase()) {
    case 'AUTHORIZED':
      return 'completed';
    case 'FAILED':
    case 'CHARGEBACK':
    case 'IN_DISPUTE':
      return 'cancelled';
    case 'PENDING':
    default:
      return 'pending';
  }
}
