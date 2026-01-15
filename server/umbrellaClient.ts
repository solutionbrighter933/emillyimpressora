const UMBRELLA_BASE_URL = 'https://api-gateway.umbrellapag.com/api';

interface UmbrellaCustomer {
  name: string;
  email: string;
  document: {
    number: string;
    type: 'CPF' | 'CNPJ';
  };
  phone: string;
  externalRef?: string;
  address: {
    street: string;
    streetNumber: string;
    complement?: string;
    zipCode: string;
    neighborhood: string;
    city: string;
    state: string;
    country: string;
  };
}

interface UmbrellaItem {
  title: string;
  unitPrice: number;
  quantity: number;
  tangible: boolean;
  externalRef?: string;
}

interface UmbrellaCreateRequest {
  amount: number;
  currency: string;
  paymentMethod: 'PIX' | 'BOLETO' | 'credit_card';
  customer: UmbrellaCustomer;
  items: UmbrellaItem[];
  pix?: {
    expiresInDays: number;
  };
  postbackUrl?: string;
  metadata?: string;
  traceable?: boolean;
  ip?: string;
}

interface UmbrellaCreateResponse {
  status: number;
  message: string;
  data: {
    id: string;
    amount: number;
    paymentMethod: string;
    status: string;
    qrCode: string | null;
    pix: {
      qrCode: string;
      expirationDate: string;
    } | null;
    createdAt: string;
  };
  error: null | string;
}

interface UmbrellaStatusResponse {
  status: number;
  message: string;
  data: {
    id: string;
    amount: number;
    paymentMethod: string;
    status: string;
    paidAt: string | null;
    qrCode: string | null;
    pix: {
      qrCode: string;
      expirationDate: string;
    } | null;
    customer: {
      document: {
        number: string;
        type: string;
      };
    };
  };
  error: null | string;
}

function getApiKey(): string {
  const apiKey = process.env.UMBRELLA_API_KEY;
  if (!apiKey) {
    throw new Error('UMBRELLA_API_KEY environment variable is not set');
  }
  return apiKey;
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

export async function createUmbrellaPixPayment(data: {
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
    const apiKey = getApiKey();
    
    let cleanDocument = data.customerDocument?.replace(/\D/g, '') || '';
    if (!cleanDocument || cleanDocument === '00000000000' || cleanDocument.length < 11) {
      cleanDocument = generateValidCPF();
    }
    
    const documentType = cleanDocument.length === 11 ? 'CPF' : 'CNPJ';
    
    const requestBody: UmbrellaCreateRequest = {
      amount: data.amountInCents,
      currency: 'BRL',
      paymentMethod: 'PIX',
      customer: {
        name: data.customerName || 'Cliente',
        email: data.customerEmail || 'cliente@email.com',
        document: {
          number: cleanDocument,
          type: documentType,
        },
        phone: data.customerPhone || '11999999999',
        address: {
          street: 'Rua Exemplo',
          streetNumber: '100',
          complement: '',
          zipCode: '01310100',
          neighborhood: 'Centro',
          city: 'São Paulo',
          state: 'SP',
          country: 'BR',
        },
      },
      items: [
        {
          title: data.productTitle,
          unitPrice: data.amountInCents,
          quantity: 1,
          tangible: true,
        },
      ],
      pix: {
        expiresInDays: 1,
      },
      postbackUrl: process.env.REPLIT_DEV_DOMAIN 
        ? `https://${process.env.REPLIT_DEV_DOMAIN}/api/webhooks/umbrella`
        : 'https://localhost:5000/api/webhooks/umbrella',
      traceable: true,
      ip: '127.0.0.1',
    };

    console.log('Umbrella request:', JSON.stringify(requestBody, null, 2));

    const response = await fetch(`${UMBRELLA_BASE_URL}/user/transactions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'User-Agent': 'UMBRELLAB2B/1.0',
      },
      body: JSON.stringify(requestBody),
    });

    const responseText = await response.text();
    console.log('Umbrella response status:', response.status);
    console.log('Umbrella response:', responseText);

    if (!response.ok) {
      console.error('Umbrella API error:', response.status, responseText);
      return {
        success: false,
        error: `Umbrella API error: ${response.status} - ${responseText}`,
      };
    }

    const result = JSON.parse(responseText) as UmbrellaCreateResponse;
    
    const pixCode = result.data.pix?.qrCode || result.data.qrCode || '';
    
    return {
      success: true,
      data: {
        id: result.data.id,
        pixCode: pixCode,
        amount: result.data.amount,
        status: result.data.status,
      },
    };
  } catch (error: any) {
    console.error('Umbrella request error:', error);
    return {
      success: false,
      error: error.message,
    };
  }
}

export async function getUmbrellaPixStatus(transactionId: string): Promise<{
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
    const apiKey = getApiKey();
    
    const response = await fetch(`${UMBRELLA_BASE_URL}/user/transactions/${transactionId}`, {
      method: 'GET',
      headers: {
        'x-api-key': apiKey,
        'User-Agent': 'UMBRELLAB2B/1.0',
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Umbrella status check error:', response.status, errorText);
      return {
        success: false,
        error: `Umbrella API error: ${response.status}`,
      };
    }

    const result = await response.json() as UmbrellaStatusResponse;
    
    console.log(`Umbrella status check for ${transactionId}: ${result.data.status}`);
    
    return {
      success: true,
      data: {
        id: result.data.id,
        status: result.data.status,
        amount: result.data.amount,
        paidAt: result.data.paidAt,
      },
    };
  } catch (error: any) {
    console.error('Umbrella status request error:', error);
    return {
      success: false,
      error: error.message,
    };
  }
}

export function mapUmbrellaStatus(status: string): 'pending' | 'completed' | 'expired' | 'cancelled' {
  const upperStatus = status.toUpperCase();
  console.log(`Mapping Umbrella status: ${status} -> ${upperStatus}`);
  
  switch (upperStatus) {
    case 'PAID':
    case 'APPROVED':
    case 'COMPLETED':
    case 'AUTHORIZED':
      console.log(`=== STATUS IS COMPLETED: ${status} ===`);
      return 'completed';
    case 'REFUSED':
    case 'REFUNDED':
    case 'CANCELED':
    case 'CANCELLED':
      return 'cancelled';
    case 'EXPIRED':
      return 'expired';
    case 'PENDING':
    case 'PROCESSING':
    case 'WAITING':
    case 'WAITING_PAYMENT':
    default:
      return 'pending';
  }
}
