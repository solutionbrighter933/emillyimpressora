import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { getUncachableStripeClient, getStripePublishableKey } from "./stripeClient";
import { createPixPayment, getPixPaymentStatus } from "./pixgoClient";

const PRODUCT_PRICES = {
  pix: 3987,
  card: 4824,
};

const PRODUCT_NAME = 'XIAOMI - Marmita Elétrica';
const PRODUCT_DESCRIPTION = 'Marmita elétrica de aço inoxidável com aquecimento rápido';

export async function registerRoutes(app: Express): Promise<Server> {
  app.get('/api/stripe/config', async (_req: Request, res: Response) => {
    try {
      const publishableKey = await getStripePublishableKey();
      res.json({ publishableKey });
    } catch (error: any) {
      console.error('Error getting Stripe config:', error);
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/checkout/create-session', async (req: Request, res: Response) => {
    try {
      const { email, phone, address, paymentMethod } = req.body;
      
      if (!email) {
        return res.status(400).json({ error: 'Email is required' });
      }

      const amount = paymentMethod === 'pix' ? PRODUCT_PRICES.pix : PRODUCT_PRICES.card;
      
      const stripe = await getUncachableStripeClient();
      
      const session = await stripe.checkout.sessions.create({
        payment_method_types: ['card'],
        mode: 'payment',
        line_items: [
          {
            price_data: {
              currency: 'brl',
              product_data: {
                name: PRODUCT_NAME,
                description: PRODUCT_DESCRIPTION,
              },
              unit_amount: amount,
            },
            quantity: 1,
          },
        ],
        customer_email: email,
        metadata: {
          phone: phone || '',
          cep: address?.cep || '',
          estado: address?.estado || '',
          cidade: address?.cidade || '',
          bairro: address?.bairro || '',
          rua: address?.rua || '',
          numero: address?.numero || '',
          complemento: address?.complemento || '',
        },
        success_url: `${req.headers.origin}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${req.headers.origin}/checkout`,
      });

      res.json({ sessionId: session.id, url: session.url });
    } catch (error: any) {
      console.error('Error creating checkout session:', error);
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/checkout/create-payment-intent', async (req: Request, res: Response) => {
    try {
      const { address, paymentMethod } = req.body;

      const amount = paymentMethod === 'pix' ? PRODUCT_PRICES.pix : PRODUCT_PRICES.card;
      
      const stripe = await getUncachableStripeClient();
      
      const paymentIntent = await stripe.paymentIntents.create({
        amount: amount,
        currency: 'brl',
        automatic_payment_methods: {
          enabled: true,
        },
        metadata: {
          cep: address?.cep || '',
          estado: address?.estado || '',
          cidade: address?.cidade || '',
          bairro: address?.bairro || '',
          rua: address?.rua || '',
          numero: address?.numero || '',
          complemento: address?.complemento || '',
        },
      });

      res.json({ 
        clientSecret: paymentIntent.client_secret,
        paymentIntentId: paymentIntent.id 
      });
    } catch (error: any) {
      console.error('Error creating payment intent:', error);
      res.status(500).json({ error: error.message });
    }
  });

  app.get('/api/checkout/session/:sessionId', async (req: Request, res: Response) => {
    try {
      const { sessionId } = req.params;
      const stripe = await getUncachableStripeClient();
      
      const session = await stripe.checkout.sessions.retrieve(sessionId);
      
      res.json({
        status: session.payment_status,
        customerEmail: session.customer_details?.email,
        amountTotal: session.amount_total,
      });
    } catch (error: any) {
      console.error('Error retrieving session:', error);
      res.status(500).json({ error: error.message });
    }
  });

  app.get('/api/checkout/payment-intent/:paymentIntentId', async (req: Request, res: Response) => {
    try {
      const { paymentIntentId } = req.params;
      const stripe = await getUncachableStripeClient();
      
      const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
      
      res.json({
        status: paymentIntent.status,
        amountTotal: paymentIntent.amount,
        currency: paymentIntent.currency,
      });
    } catch (error: any) {
      console.error('Error retrieving payment intent:', error);
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/pix/create', async (req: Request, res: Response) => {
    try {
      const externalId = `alimosty_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      const amountInReais = PRODUCT_PRICES.pix / 100;

      const result = await createPixPayment({
        amount: amountInReais,
        description: PRODUCT_NAME,
        external_id: externalId,
      });

      if (!result.success || !result.data) {
        console.error('PixGo error:', result);
        return res.status(400).json({ 
          error: result.message || 'Erro ao criar pagamento PIX',
          details: result.error
        });
      }

      res.status(201).json({
        success: true,
        paymentId: result.data.payment_id,
        pixCode: result.data.qr_code,
        amount: result.data.amount,
        expiresAt: result.data.expires_at,
        createdAt: result.data.created_at,
      });
    } catch (error: any) {
      console.error('Error creating PIX payment:', error);
      res.status(500).json({ error: error.message });
    }
  });

  app.get('/api/pix/status/:paymentId', async (req: Request, res: Response) => {
    try {
      const { paymentId } = req.params;
      
      const result = await getPixPaymentStatus(paymentId);

      if (!result.success || !result.data) {
        return res.status(400).json({ 
          error: result.message || 'Erro ao verificar status',
          details: result.error
        });
      }

      res.json({
        success: true,
        status: result.data.status,
        paymentId: result.data.payment_id,
        amount: result.data.amount,
      });
    } catch (error: any) {
      console.error('Error checking PIX status:', error);
      res.status(500).json({ error: error.message });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
