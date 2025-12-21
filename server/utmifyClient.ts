const UTMIFY_API_URL = 'https://api.utmify.com.br/api-credentials/orders';

interface UtmifyCustomer {
  name: string;
  email: string;
  phone: string | null;
  document: string | null;
  country?: string;
  ip?: string;
}

interface UtmifyProduct {
  id: string;
  name: string;
  planId: string | null;
  planName: string | null;
  quantity: number;
  priceInCents: number;
}

interface UtmifyTrackingParameters {
  src: string | null;
  sck: string | null;
  utm_source: string | null;
  utm_campaign: string | null;
  utm_medium: string | null;
  utm_content: string | null;
  utm_term: string | null;
}

interface UtmifyCommission {
  totalPriceInCents: number;
  gatewayFeeInCents: number;
  userCommissionInCents: number;
  currency?: 'BRL' | 'USD' | 'EUR' | 'GBP' | 'ARS' | 'CAD' | 'COP' | 'MXN' | 'PYG' | 'CLP' | 'PEN' | 'PLN';
}

interface UtmifyOrderPayload {
  orderId: string;
  platform: string;
  paymentMethod: 'credit_card' | 'boleto' | 'pix' | 'paypal' | 'free_price';
  status: 'waiting_payment' | 'paid' | 'refused' | 'refunded' | 'chargedback';
  createdAt: string;
  approvedDate: string | null;
  refundedAt: string | null;
  customer: UtmifyCustomer;
  products: UtmifyProduct[];
  trackingParameters: UtmifyTrackingParameters;
  commission: UtmifyCommission;
  isTest?: boolean;
}

function getApiToken(): string {
  const apiToken = process.env.UTMIFY_API_KEY;
  if (!apiToken) {
    throw new Error('UTMIFY_API_KEY environment variable is not set');
  }
  return apiToken;
}

function formatDateUTC(date: Date): string {
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())} ${pad(date.getUTCHours())}:${pad(date.getUTCMinutes())}:${pad(date.getUTCSeconds())}`;
}

export async function sendUtmifyPendingOrder(params: {
  orderId: string;
  amountInCents: number;
  customerName: string;
  customerEmail: string;
  customerPhone: string | null;
  customerDocument: string | null;
  productName: string;
  clientIp?: string;
}): Promise<{ success: boolean; error?: string }> {
  try {
    const apiToken = getApiToken();
    
    const now = new Date();
    
    const payload: UtmifyOrderPayload = {
      orderId: params.orderId,
      platform: 'EmillyAchadinhos',
      paymentMethod: 'pix',
      status: 'waiting_payment',
      createdAt: formatDateUTC(now),
      approvedDate: null,
      refundedAt: null,
      customer: {
        name: params.customerName,
        email: params.customerEmail,
        phone: params.customerPhone,
        document: params.customerDocument,
        country: 'BR',
        ip: params.clientIp,
      },
      products: [
        {
          id: 'impressora_termica_mt610',
          name: params.productName,
          planId: null,
          planName: null,
          quantity: 1,
          priceInCents: params.amountInCents,
        },
      ],
      trackingParameters: {
        src: null,
        sck: null,
        utm_source: null,
        utm_campaign: null,
        utm_medium: null,
        utm_content: null,
        utm_term: null,
      },
      commission: {
        totalPriceInCents: params.amountInCents,
        gatewayFeeInCents: 0,
        userCommissionInCents: params.amountInCents,
        currency: 'BRL',
      },
    };

    console.log('=== SENDING UTMIFY PENDING ORDER ===');
    console.log('Order ID:', params.orderId);
    console.log('Amount:', params.amountInCents / 100, 'BRL');

    const response = await fetch(UTMIFY_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-token': apiToken,
        'x-api-key': apiToken,
      },
      body: JSON.stringify(payload),
    });

    const responseText = await response.text();
    console.log('Utmify pending response status:', response.status);
    console.log('Utmify pending response:', responseText);

    if (!response.ok) {
      console.error('Utmify API error:', response.status, responseText);
      return {
        success: false,
        error: `Utmify API error: ${response.status} - ${responseText}`,
      };
    }

    console.log('Utmify: Pending order sent successfully');
    return { success: true };
  } catch (error: any) {
    console.error('Utmify pending request error:', error);
    return {
      success: false,
      error: error.message,
    };
  }
}

export async function sendUtmifyPurchase(params: {
  orderId: string;
  amountInCents: number;
  customerName: string;
  customerEmail: string;
  customerPhone: string | null;
  customerDocument: string | null;
  productName: string;
  clientIp?: string;
  createdAt?: Date;
  paidAt?: Date;
}): Promise<{ success: boolean; error?: string }> {
  try {
    const apiToken = getApiToken();
    
    const now = new Date();
    const createdAt = params.createdAt || now;
    const paidAt = params.paidAt || now;
    
    const payload: UtmifyOrderPayload = {
      orderId: params.orderId,
      platform: 'EmillyAchadinhos',
      paymentMethod: 'pix',
      status: 'paid',
      createdAt: formatDateUTC(createdAt),
      approvedDate: formatDateUTC(paidAt),
      refundedAt: null,
      customer: {
        name: params.customerName,
        email: params.customerEmail,
        phone: params.customerPhone,
        document: params.customerDocument,
        country: 'BR',
        ip: params.clientIp,
      },
      products: [
        {
          id: 'impressora_termica_mt610',
          name: params.productName,
          planId: null,
          planName: null,
          quantity: 1,
          priceInCents: params.amountInCents,
        },
      ],
      trackingParameters: {
        src: null,
        sck: null,
        utm_source: null,
        utm_campaign: null,
        utm_medium: null,
        utm_content: null,
        utm_term: null,
      },
      commission: {
        totalPriceInCents: params.amountInCents,
        gatewayFeeInCents: 0,
        userCommissionInCents: params.amountInCents,
        currency: 'BRL',
      },
    };

    console.log('=== SENDING UTMIFY PURCHASE ===');
    console.log('Order ID:', params.orderId);
    console.log('Amount:', params.amountInCents / 100, 'BRL');

    const response = await fetch(UTMIFY_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-token': apiToken,
        'x-api-key': apiToken,
      },
      body: JSON.stringify(payload),
    });

    const responseText = await response.text();
    console.log('Utmify response status:', response.status);
    console.log('Utmify response:', responseText);

    if (!response.ok) {
      console.error('Utmify API error:', response.status, responseText);
      return {
        success: false,
        error: `Utmify API error: ${response.status} - ${responseText}`,
      };
    }

    console.log('Utmify: Purchase sent successfully');
    return { success: true };
  } catch (error: any) {
    console.error('Utmify request error:', error);
    return {
      success: false,
      error: error.message,
    };
  }
}
