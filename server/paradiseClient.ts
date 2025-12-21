const PARADISE_BASE_URL = 'https://multi.paradisepags.com/api/v1';

export async function createParadisePixPayment(data: {
  amountInCents: number;
  customerName: string;
  customerEmail: string;
  customerDocument: string;
  customerPhone: string;
  productTitle: string;
  reference: string;
  productHash: string;
}) {
  try {
    const apiKey = process.env.PARADISE_API_KEY;

    if (!apiKey) {
      throw new Error('PARADISE_API_KEY environment variable is not set');
    }

    const payload = {
      amount: data.amountInCents,
      description: data.productTitle,
      reference: data.reference,
      productHash: data.productHash,
      customer: {
        name: data.customerName,
        email: data.customerEmail,
        phone: data.customerPhone.replace(/\D/g, ''),
        document: data.customerDocument.replace(/\D/g, '') || '00000000000',
      },
    };

    console.log('Paradise request payload:', JSON.stringify(payload, null, 2));

    const response = await fetch(`${PARADISE_BASE_URL}/transaction.php`, {
      method: 'POST',
      headers: {
        'X-API-Key': apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const result = await response.json();
    console.log('Paradise response:', JSON.stringify(result, null, 2));

    if (result.status !== 'success') {
      return {
        success: false,
        error: result.message || 'Erro ao criar pagamento na Paradise Pags',
      };
    }

    return {
      success: true,
      data: {
        id: result.transaction_id.toString(),
        pixCode: result.qr_code,
        amount: result.amount,
        status: 'pending',
      },
    };
  } catch (error: any) {
    console.error('Paradise creation error:', error);
    return { success: false, error: error.message };
  }
}

export async function getParadisePixStatus(transactionId: string) {
  try {
    const apiKey = process.env.PARADISE_API_KEY;
    
    // According to docs: /api/v1/query.php?action=get_transaction&id={id}
    const response = await fetch(`${PARADISE_BASE_URL}/query.php?action=get_transaction&id=${transactionId}`, {
      method: 'GET',
      headers: {
        'X-API-Key': apiKey!,
      },
    });

    const result = await response.json();

    if (!response.ok || result.error) {
      return { success: false, error: result.message || 'Erro ao consultar status' };
    }

    return {
      success: true,
      data: {
        id: result.id.toString(),
        status: result.status,
        amount: result.amount,
        paidAt: result.updated_at,
      },
    };
  } catch (error: any) {
    console.error('Paradise status error:', error);
    return { success: false, error: error.message };
  }
}

export function mapParadiseStatus(status: string): 'pending' | 'completed' | 'expired' | 'cancelled' {
  switch (status.toLowerCase()) {
    case 'approved':
    case 'paid':
    case 'completed':
      return 'completed';
    case 'failed':
    case 'refused':
    case 'cancelled':
      return 'cancelled';
    case 'pending':
    default:
      return 'pending';
  }
}
