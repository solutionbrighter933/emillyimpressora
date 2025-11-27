const EVOPAY_BASE_URL = 'https://pix.evopay.cash/v1';

interface EvoPayCreateRequest {
  amount: number;
  callbackUrl?: string;
  payerName?: string;
  payerDocument?: string;
  payerEmail?: string;
}

interface EvoPayCreateResponse {
  id: string;
  status: 'PENDING' | 'COMPLETED' | 'CANCELED';
  amount: number;
  taxAmount?: number;
  amountWithTax?: number;
  qrCodeText: string;
  qrCodeBase64: string;
  qrCodeUrl: string;
}

interface EvoPayStatusResponse {
  id: string;
  status: 'PENDING' | 'COMPLETED' | 'CANCELED';
  amount: number;
  type: string;
  qrCodeText: string;
  qrCodeBase64: string;
  qrCodeUrl: string;
  payerName?: string;
  payerCPF?: string;
}

function getApiKey(): string {
  const apiKey = process.env.EVOPAY_API_KEY;
  if (!apiKey) {
    throw new Error('EVOPAY_API_KEY environment variable is not set');
  }
  return apiKey;
}

export async function createEvoPayPixPayment(data: EvoPayCreateRequest): Promise<{
  success: boolean;
  data?: EvoPayCreateResponse;
  error?: string;
}> {
  try {
    const apiKey = getApiKey();
    
    const response = await fetch(`${EVOPAY_BASE_URL}/pix`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'API-Key': apiKey,
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('EvoPay API error:', response.status, errorText);
      return {
        success: false,
        error: `EvoPay API error: ${response.status}`,
      };
    }

    const result = await response.json();
    return {
      success: true,
      data: result as EvoPayCreateResponse,
    };
  } catch (error: any) {
    console.error('EvoPay request error:', error);
    return {
      success: false,
      error: error.message,
    };
  }
}

export async function getEvoPayPixStatus(transactionId: string): Promise<{
  success: boolean;
  data?: EvoPayStatusResponse;
  error?: string;
}> {
  try {
    const apiKey = getApiKey();
    
    const response = await fetch(`${EVOPAY_BASE_URL}/pix?id=${transactionId}`, {
      method: 'GET',
      headers: {
        'API-Key': apiKey,
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('EvoPay status check error:', response.status, errorText);
      return {
        success: false,
        error: `EvoPay API error: ${response.status}`,
      };
    }

    const result = await response.json();
    return {
      success: true,
      data: result as EvoPayStatusResponse,
    };
  } catch (error: any) {
    console.error('EvoPay status request error:', error);
    return {
      success: false,
      error: error.message,
    };
  }
}

export function mapEvoPayStatus(status: string): 'pending' | 'completed' | 'expired' | 'cancelled' {
  switch (status) {
    case 'COMPLETED':
      return 'completed';
    case 'CANCELED':
      return 'cancelled';
    case 'PENDING':
    default:
      return 'pending';
  }
}
