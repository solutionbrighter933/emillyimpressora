const PODPAY_BASE_URL = 'https://api.podpay.co/v1';

export async function createPodpayPixPayment(data: {
  amountInCents: number;
  customerName: string;
  customerEmail: string;
  customerDocument: string;
  customerPhone: string;
  productTitle: string;
}) {
  try {
    const publicKey = process.env.PODPAY_PUBLIC_KEY;
    const secretKey = process.env.PODPAY_SECRET_KEY;

    if (!publicKey || !secretKey) {
      throw new Error('PODPAY_PUBLIC_KEY and PODPAY_SECRET_KEY must be set');
    }

    const auth = 'Basic ' + Buffer.from(`${publicKey}:${secretKey}`).toString('base64');

    const payload = {
      amount: data.amountInCents,
      paymentMethod: 'pix',
      customer: {
        name: data.customerName,
        email: data.customerEmail,
        document: {
          number: data.customerDocument.replace(/\D/g, '') || '00000000000',
          type: 'cpf'
        },
        phoneNumber: data.customerPhone.replace(/\D/g, ''),
      },
      items: [
        {
          title: data.productTitle,
          unitPrice: data.amountInCents,
          quantity: 1,
          tangible: true,
        },
      ],
    };

    console.log('Podpay request payload:', JSON.stringify(payload, null, 2));

    const response = await fetch(`${PODPAY_BASE_URL}/transactions`, {
      method: 'POST',
      headers: {
        Authorization: auth,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const result = await response.json();
    console.log('Podpay response:', JSON.stringify(result, null, 2));

    if (!response.ok) {
      return {
        success: false,
        error: result.message || 'Erro ao criar pagamento na Podpay',
      };
    }

    return {
      success: true,
      data: {
        id: result.id,
        pixCode: result.pix?.qrcode,
        amount: result.amount,
        status: result.status,
      },
    };
  } catch (error: any) {
    console.error('Podpay creation error:', error);
    return { success: false, error: error.message };
  }
}

export async function getPodpayPixStatus(transactionId: string) {
  try {
    const publicKey = process.env.PODPAY_PUBLIC_KEY;
    const secretKey = process.env.PODPAY_SECRET_KEY;
    const auth = 'Basic ' + Buffer.from(`${publicKey}:${secretKey}`).toString('base64');

    const response = await fetch(`${PODPAY_BASE_URL}/transactions/${transactionId}`, {
      method: 'GET',
      headers: {
        Authorization: auth,
      },
    });

    const result = await response.json();

    if (!response.ok) {
      return { success: false, error: result.message };
    }

    return {
      success: true,
      data: {
        id: result.id,
        status: result.status,
        amount: result.amount,
        paidAt: result.paid_at,
      },
    };
  } catch (error: any) {
    console.error('Podpay status error:', error);
    return { success: false, error: error.message };
  }
}

export function mapPodpayStatus(status: string): 'pending' | 'completed' | 'expired' | 'cancelled' {
  switch (status.toLowerCase()) {
    case 'paid':
    case 'completed':
      return 'completed';
    case 'failed':
    case 'refused':
    case 'cancelled':
      return 'cancelled';
    case 'expired':
      return 'expired';
    case 'waiting_payment':
    case 'pending':
    default:
      return 'pending';
  }
}
