const BLACKCAT_BASE_URL = 'https://api.blackcatpagamentos.com/v1';

interface BlackCatTransactionRequest {
  amount: number;
  paymentMethod: 'pix' | 'credit_card' | 'boleto';
  currency?: string;
  pix?: {
    expiresInMinutes?: number;
  };
  items: Array<{
    title: string;
    quantity: number;
    unitPrice: number;
    tangible: boolean;
  }>;
  customer: {
    name: string;
    email: string;
    phone: string;
    document: {
      type: 'cpf' | 'cnpj';
      number: string;
    };
    address?: {
      country: string;
      state: string;
      city: string;
      neighborhood: string;
      street: string;
      streetNumber: string;
      complement?: string;
      zipCode: string;
    };
  };
  shipping?: {
    name: string;
    fee: number;
    address: {
      country: string;
      state: string;
      city: string;
      neighborhood: string;
      street: string;
      streetNumber: string;
      complement?: string;
      zipCode: string;
    };
  };
  externalRef?: string;
  ip?: string;
}

interface BlackCatTransactionResponse {
  id: number;
  status: 'pending' | 'processing' | 'authorized' | 'paid' | 'refunded' | 'waiting_payment' | 'refused' | 'chargedback' | 'analyzing' | 'pending_refund';
  amount: number;
  paidAmount?: number;
  refundedAmount?: number;
  currency: string;
  paymentMethod: string;
  pix?: {
    qrcode: string;
    end2EndId?: string;
    receiptUrl?: string;
    expirationDate?: string;
  };
  customer: {
    id: string;
    name: string;
    email: string;
  };
  createdAt: string;
  updatedAt: string;
}

interface BlackCatStatusResponse {
  id: number;
  status: 'pending' | 'processing' | 'authorized' | 'paid' | 'refunded' | 'waiting_payment' | 'refused' | 'chargedback' | 'analyzing' | 'pending_refund';
  amount: number;
  paidAmount?: number;
  currency: string;
  paymentMethod: string;
  pix?: {
    qrcode: string;
    end2EndId?: string;
    receiptUrl?: string;
    expirationDate?: string;
  };
  createdAt: string;
  updatedAt: string;
}

function getCredentials(): { publicKey: string; secretKey: string } {
  const publicKey = process.env.BLACKCAT_PUBLIC_KEY;
  const secretKey = process.env.BLACKCAT_SECRET_KEY;
  
  if (!publicKey || !secretKey) {
    throw new Error('BLACKCAT_PUBLIC_KEY and BLACKCAT_SECRET_KEY must be set');
  }
  
  return { publicKey, secretKey };
}

function getAuthHeader(): string {
  const { publicKey, secretKey } = getCredentials();
  return 'Basic ' + Buffer.from(publicKey + ':' + secretKey).toString('base64');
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

function generateExternalRef(): string {
  return `PIX_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
}

export async function createBlackCatPixPayment(data: {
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
    qrCodeUrl?: string;
    amount: number;
    status: string;
  };
  error?: string;
}> {
  try {
    const authHeader = getAuthHeader();
    
    let cleanDocument = data.customerDocument?.replace(/\D/g, '') || '';
    if (!cleanDocument || cleanDocument === '00000000000' || cleanDocument.length < 11) {
      cleanDocument = generateValidCPF();
    }
    
    const externalRef = generateExternalRef();
    
    const requestBody: BlackCatTransactionRequest = {
      amount: data.amountInCents,
      paymentMethod: 'pix',
      currency: 'BRL',
      pix: {
        expiresInMinutes: 30,
      },
      items: [
        {
          title: data.productTitle || 'Impressora Térmica Portátil iDPRT MT610',
          quantity: 1,
          unitPrice: data.amountInCents,
          tangible: true,
        },
      ],
      customer: {
        name: data.customerName || 'Cliente',
        email: data.customerEmail || 'cliente@email.com',
        phone: (data.customerPhone || '11999999999').replace(/\D/g, ''),
        document: {
          type: 'cpf',
          number: cleanDocument,
        },
        address: {
          country: 'br',
          state: data.address?.estado || 'SP',
          city: data.address?.cidade || 'Sao Paulo',
          neighborhood: data.address?.bairro || 'Centro',
          street: data.address?.rua || 'Avenida Paulista',
          streetNumber: data.address?.numero || '100',
          complement: data.address?.complemento || '',
          zipCode: (data.address?.cep || '01310100').replace(/\D/g, ''),
        },
      },
      shipping: {
        name: data.customerName || 'Cliente',
        fee: 0,
        address: {
          country: 'br',
          state: data.address?.estado || 'SP',
          city: data.address?.cidade || 'Sao Paulo',
          neighborhood: data.address?.bairro || 'Centro',
          street: data.address?.rua || 'Avenida Paulista',
          streetNumber: data.address?.numero || '100',
          complement: data.address?.complemento || '',
          zipCode: (data.address?.cep || '01310100').replace(/\D/g, ''),
        },
      },
      externalRef: externalRef,
      ip: data.clientIp || '127.0.0.1',
    };

    console.log('BlackCat transaction request:', JSON.stringify(requestBody, null, 2));

    const response = await fetch(`${BLACKCAT_BASE_URL}/transactions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Authorization': authHeader,
      },
      body: JSON.stringify(requestBody),
    });

    const responseText = await response.text();
    console.log('BlackCat transaction response status:', response.status);
    console.log('BlackCat transaction response:', responseText);

    if (!response.ok) {
      console.error('BlackCat transaction error:', response.status, responseText);
      return {
        success: false,
        error: `BlackCat error: ${response.status} - ${responseText}`,
      };
    }

    const result: BlackCatTransactionResponse = JSON.parse(responseText);
    
    if (!result.pix?.qrcode) {
      return {
        success: false,
        error: 'BlackCat did not return PIX QR code',
      };
    }
    
    return {
      success: true,
      data: {
        id: String(result.id),
        pixCode: result.pix.qrcode,
        amount: data.amountInCents,
        status: result.status,
      },
    };
  } catch (error: any) {
    console.error('BlackCat transaction request error:', error);
    return {
      success: false,
      error: error.message,
    };
  }
}

export async function getBlackCatPixStatus(transactionId: string): Promise<{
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
    const authHeader = getAuthHeader();
    
    const response = await fetch(`${BLACKCAT_BASE_URL}/transactions/${transactionId}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Authorization': authHeader,
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('BlackCat status check error:', response.status, errorText);
      return {
        success: false,
        error: `BlackCat error: ${response.status}`,
      };
    }

    const result: BlackCatStatusResponse = await response.json();
    
    return {
      success: true,
      data: {
        id: String(result.id),
        status: result.status,
        amount: result.amount,
        paidAt: result.updatedAt,
      },
    };
  } catch (error: any) {
    console.error('BlackCat status request error:', error);
    return {
      success: false,
      error: error.message,
    };
  }
}

export function mapBlackCatStatus(status: string): 'pending' | 'completed' | 'expired' | 'cancelled' {
  switch (status.toLowerCase()) {
    case 'paid':
    case 'authorized':
      return 'completed';
    case 'refused':
    case 'chargedback':
    case 'refunded':
    case 'pending_refund':
      return 'cancelled';
    case 'pending':
    case 'processing':
    case 'waiting_payment':
    case 'analyzing':
    default:
      return 'pending';
  }
}
