import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import crypto from "crypto";
import { getUncachableStripeClient, getStripePublishableKey } from "./stripeClient";
import { createPushinPayPixPayment, getPushinPayPixStatus, mapPushinPayStatus } from "./pushinpayClient";
import { sendUtmifyPurchase, sendUtmifyPendingOrder } from "./utmifyClient";
import { db } from "./db";
import { customers } from "@shared/schema";
import { eq } from "drizzle-orm";

const META_PIXEL_ID = '1407147704078227';
const META_ACCESS_TOKEN = process.env.META_ACCESS_TOKEN;

function sha256Hash(value: string): string {
  return crypto.createHash('sha256').update(value.trim().toLowerCase()).digest('hex');
}

async function sendMetaConversionEvent(params: {
  eventName: string;
  value: number;
  currency: string;
  email?: string;
  phone?: string;
  contentId?: string;
  contentName?: string;
  clientIp?: string;
  userAgent?: string;
  eventId: string;
}) {
  if (!META_ACCESS_TOKEN) {
    console.log('META_ACCESS_TOKEN not configured, skipping Conversions API');
    return;
  }

  try {
    const eventTime = Math.floor(Date.now() / 1000);

    const userData: Record<string, string> = {};
    if (params.email) {
      userData.em = sha256Hash(params.email);
    }
    if (params.phone) {
      const cleanPhone = params.phone.replace(/\D/g, '');
      userData.ph = sha256Hash(cleanPhone);
    }
    if (params.clientIp) {
      userData.client_ip_address = params.clientIp;
    }
    if (params.userAgent) {
      userData.client_user_agent = params.userAgent;
    }

    const payload = {
      data: [{
        event_name: params.eventName,
        event_time: eventTime,
        event_id: params.eventId,
        action_source: 'website',
        user_data: userData,
        custom_data: {
          value: params.value,
          currency: params.currency,
          content_ids: params.contentId ? [params.contentId] : ['impressora_termica'],
          content_name: params.contentName || 'iDPRT MT610 - Impressora Termica Inkless',
          content_type: 'product',
          num_items: 1,
        },
      }],
      access_token: META_ACCESS_TOKEN,
    };

    console.log('=== SENDING META CONVERSIONS API EVENT ===');
    console.log('Event:', params.eventName, 'Value:', params.value, params.currency);

    const response = await fetch(
      `https://graph.facebook.com/v19.0/${META_PIXEL_ID}/events`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }
    );

    const result = await response.json();
    console.log('Meta Conversions API response:', JSON.stringify(result));
    
    if (result.error) {
      console.error('Meta Conversions API error:', result.error);
    } else {
      console.log('Meta Conversions API: Purchase event sent successfully');
    }
  } catch (error) {
    console.error('Error sending Meta Conversion event:', error);
  }
}

const PRODUCT_PRICES = {
  pix: 3998,
  card: 4899,
};

const ORDER_BUMP_PRICE = 1999;

const PRODUCT_NAME = 'Impressora Térmica Portátil iDPRT MT610';
const PRODUCT_DESCRIPTION = 'Impressora térmica portátil A4 Bluetooth sem tinta';

const N8N_WEBHOOK_URL = 'https://caralho-n8n.cjrr1u.easypanel.host/webhook/emilly';

const pendingWebhooks = new Map<string, NodeJS.Timeout>();

function formatPhoneNumber(phone: string): string {
  const cleaned = phone.replace(/\D/g, '');
  if (!cleaned.startsWith('55') && cleaned.length <= 11) {
    return '55' + cleaned;
  }
  return cleaned;
}

async function sendRecoveryWebhook(customerId: string) {
  try {
    const [customer] = await db.select().from(customers).where(eq(customers.id, customerId));
    
    if (!customer) {
      console.log(`Customer ${customerId} not found for webhook`);
      return;
    }
    
    if (customer.paymentStatus === 'completed') {
      console.log(`Customer ${customerId} already paid, skipping webhook`);
      return;
    }
    
    if (customer.webhookSent === 'yes') {
      console.log(`Webhook already sent for customer ${customerId}`);
      return;
    }
    
    const firstName = customer.nome.split(' ')[0];
    const message = `Oii ${firstName}, tudo bem? aqui é a Emilly! vi que você não terminou a sua compra da Impressora na Emilly Achadinhos! Quer uma ajudinha? Temos condições especiais pra você finalizar agora!`;
    
    const webhookPayload = {
      nome: customer.nome,
      telefone: formatPhoneNumber(customer.telefone),
      mensagem: message,
      paymentId: customer.paymentId,
      valor: (customer.amount / 100).toFixed(2),
      status: customer.paymentStatus,
    };
    
    console.log('=== SENDING N8N WEBHOOK ===');
    console.log('URL:', N8N_WEBHOOK_URL);
    console.log('Payload:', JSON.stringify(webhookPayload, null, 2));
    
    const response = await fetch(N8N_WEBHOOK_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(webhookPayload),
    });
    
    console.log('Webhook response status:', response.status);
    
    await db.update(customers)
      .set({ webhookSent: 'yes' })
      .where(eq(customers.id, customerId));
    
    console.log(`Recovery webhook sent for customer ${customerId}`);
  } catch (error) {
    console.error('Error sending recovery webhook:', error);
  }
}

function scheduleRecoveryWebhook(customerId: string) {
  if (pendingWebhooks.has(customerId)) {
    clearTimeout(pendingWebhooks.get(customerId)!);
  }
  
  const timeoutId = setTimeout(() => {
    sendRecoveryWebhook(customerId);
    pendingWebhooks.delete(customerId);
  }, 10 * 60 * 1000); // 10 minutos
  
  pendingWebhooks.set(customerId, timeoutId);
  console.log(`Scheduled recovery webhook for customer ${customerId} in 10 minutes`);
}

function cancelRecoveryWebhook(customerId: string) {
  if (pendingWebhooks.has(customerId)) {
    clearTimeout(pendingWebhooks.get(customerId)!);
    pendingWebhooks.delete(customerId);
    console.log(`Cancelled recovery webhook for customer ${customerId}`);
  }
}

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
      const { address, paymentMethod, orderBump } = req.body;

      let amount = paymentMethod === 'pix' ? PRODUCT_PRICES.pix : PRODUCT_PRICES.card;
      
      if (orderBump) {
        amount += ORDER_BUMP_PRICE;
      }
      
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
          orderBump: orderBump ? 'true' : 'false',
        },
      });

      res.json({ 
        clientSecret: paymentIntent.client_secret,
        paymentIntentId: paymentIntent.id,
        totalAmount: amount 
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
      const { orderBump, customerName, customerEmail, customerDocument, customerPhone, specialPrice, address } = req.body;

      let amountInCents: number;
      
      if (specialPrice !== undefined && typeof specialPrice === 'number') {
        amountInCents = Math.round(specialPrice * 100);
      } else {
        amountInCents = PRODUCT_PRICES.pix;
      }
      
      if (orderBump) {
        amountInCents += ORDER_BUMP_PRICE;
      }

      const result = await createPushinPayPixPayment({
        amountInCents,
        customerName: customerName || 'Cliente',
        customerEmail: customerEmail || 'cliente@email.com',
        customerDocument: customerDocument || '',
        customerPhone: customerPhone,
        productTitle: orderBump 
          ? `${PRODUCT_NAME} + Kit Completo Profissional` 
          : PRODUCT_NAME,
      });

      if (!result.success || !result.data) {
        console.error('PushinPay error:', result);
        return res.status(400).json({ 
          error: 'Erro ao criar pagamento PIX',
          details: result.error
        });
      }

      let customerId: string | null = null;
      const hasValidName = customerName && customerName.trim().length >= 2;
      const hasValidPhone = customerPhone && customerPhone.replace(/\D/g, '').length >= 10;
      
      if (hasValidName && hasValidPhone) {
        try {
          const normalizedPhone = formatPhoneNumber(customerPhone);
          
          const [newCustomer] = await db.insert(customers).values({
            nome: customerName.trim(),
            telefone: normalizedPhone,
            paymentId: result.data.id,
            amount: amountInCents,
            paymentStatus: 'pending',
          }).returning();
          
          customerId = newCustomer.id;
          console.log(`Customer saved: ${customerId} - ${customerName} - ${normalizedPhone}`);
          
          scheduleRecoveryWebhook(customerId);
        } catch (dbError) {
          console.error('Error saving customer:', dbError);
        }
      } else {
        console.log('Customer not saved - missing valid name or phone');
      }

      sendUtmifyPendingOrder({
        orderId: result.data.id,
        amountInCents: amountInCents,
        customerName: customerName || 'Cliente',
        customerEmail: customerEmail || 'cliente@email.com',
        customerPhone: customerPhone || null,
        customerDocument: customerDocument || '00000000000',
        productName: orderBump 
          ? 'Impressora Térmica Portátil iDPRT MT610 + Kit Completo Profissional' 
          : 'Impressora Térmica Portátil iDPRT MT610',
        clientIp: req.ip || req.headers['x-forwarded-for'] as string,
      }).catch(err => console.error('Utmify pending error:', err));

      res.status(201).json({
        success: true,
        paymentId: result.data.id,
        pixCode: result.data.pixCode,
        amount: result.data.amount,
        totalAmount: amountInCents,
        customerId: customerId,
      });
    } catch (error: any) {
      console.error('Error creating PIX payment:', error);
      res.status(500).json({ error: error.message });
    }
  });

  app.get('/api/pix/status/:paymentId', async (req: Request, res: Response) => {
    try {
      const { paymentId } = req.params;
      
      const result = await getPushinPayPixStatus(paymentId);

      if (!result.success || !result.data) {
        return res.status(400).json({ 
          error: 'Erro ao verificar status',
          details: result.error
        });
      }

      const mappedStatus = mapPushinPayStatus(result.data.status);
      
      if (mappedStatus === 'completed') {
        try {
          const [customer] = await db.select().from(customers).where(eq(customers.paymentId, paymentId));
          if (customer) {
            cancelRecoveryWebhook(customer.id);
            
            await db.update(customers)
              .set({ paymentStatus: 'completed' })
              .where(eq(customers.id, customer.id));
            
            console.log(`Payment confirmed for customer ${customer.id}, webhook cancelled`);
            
            const valueInReais = result.data.amount ? result.data.amount / 100 : customer.amount / 100;
            const amountInCents = result.data.amount || customer.amount;
            
            // Use the same paymentId as eventId for deduplication between Pixel and CAPI
            const eventId = `purchase_${paymentId}`;
            
            console.log(`=== NOTIFYING META & UTMIFY: ${customer.nome} - R$ ${valueInReais} (EventID: ${eventId}) ===`);
            
            // Wait for notifications to complete before proceeding
            try {
              await Promise.all([
                sendMetaConversionEvent({
                  eventName: 'Purchase',
                  value: valueInReais,
                  currency: 'BRL',
                  phone: customer.telefone,
                  contentId: 'impressora_termica',
                  contentName: 'iDPRT MT610 - Impressora Termica Inkless',
                  clientIp: req.ip || req.headers['x-forwarded-for'] as string,
                  userAgent: req.headers['user-agent'],
                  eventId: eventId,
                }),
                sendUtmifyPurchase({
                  orderId: paymentId,
                  amountInCents: amountInCents,
                  customerName: customer.nome,
                  customerEmail: 'cliente@email.com',
                  customerPhone: customer.telefone,
                  customerDocument: result.data?.payerDocument || null,
                  productName: 'Impressora Térmica Portátil iDPRT MT610',
                  clientIp: req.ip || req.headers['x-forwarded-for'] as string,
                })
              ]);
              console.log('=== ALL NOTIFICATIONS SENT SUCCESSFULLY ===');
            } catch (err) {
              console.error('Error in confirmation notifications:', err);
            }
          }
        } catch (dbError) {
          console.error('Error updating customer payment status:', dbError);
        }
      }

      res.json({
        success: true,
        status: mappedStatus,
        paymentId: result.data.id,
        amount: result.data.amount,
        paidAt: result.data.paidAt,
      });
    } catch (error: any) {
      console.error('Error checking PIX status:', error);
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/webhooks/pushinpay', async (req: Request, res: Response) => {
    try {
      const { id, status, value, payer_name, payer_national_registration } = req.body;
      console.log(`PushinPay Webhook received: ID ${id}, Status: ${status}`);

      if (status === 'paid') {
        const transaction_id = id;
        const amount = value;
        const [customerDb] = await db.select().from(customers).where(eq(customers.paymentId, transaction_id.toString()));
        
        if (customerDb && customerDb.paymentStatus !== 'completed') {
          cancelRecoveryWebhook(customerDb.id);
          
          await db.update(customers)
            .set({ paymentStatus: 'completed' })
            .where(eq(customers.id, customerDb.id));

          const valueInReais = amount / 100;
          const eventId = `purchase_${transaction_id}`;
          
          console.log(`=== WEBHOOK NOTIFYING META & UTMIFY: ${customerDb.nome} - R$ ${valueInReais} (EventID: ${eventId}) ===`);
          
          // Wait for notifications to complete for webhook
          try {
            await Promise.all([
              sendMetaConversionEvent({
                eventName: 'Purchase',
                value: valueInReais,
                currency: 'BRL',
                phone: customerDb.telefone,
                contentId: 'impressora_termica',
                contentName: 'iDPRT MT610 - Impressora Termica Inkless',
                clientIp: req.ip || req.headers['x-forwarded-for'] as string,
                userAgent: req.headers['user-agent'],
                eventId: eventId,
              }),
              sendUtmifyPurchase({
                orderId: transaction_id.toString(),
                amountInCents: amount,
                customerName: customerDb.nome,
                customerEmail: 'cliente@email.com',
                customerPhone: customerDb.telefone,
                customerDocument: payer_national_registration || null,
                productName: 'Impressora Térmica Portátil iDPRT MT610',
                clientIp: req.ip || req.headers['x-forwarded-for'] as string,
              })
            ]);
            console.log('=== WEBHOOK ALL NOTIFICATIONS SENT SUCCESSFULLY ===');
          } catch (err) {
            console.error('Error in webhook notifications:', err);
          }
        }
      }

      res.json({ success: true });
    } catch (error: any) {
      console.error('PushinPay Webhook error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  app.post('/api/chat/emilly', async (req: Request, res: Response) => {
    try {
      const { message, history } = req.body;

      if (!message) {
        return res.status(400).json({ error: 'Message is required' });
      }

      const openaiApiKey = process.env.OPENAI_API_KEY;
      if (!openaiApiKey) {
        return res.status(500).json({ error: 'OpenAI API key not configured' });
      }

      const systemPrompt = `Você é a Emilly, uma atendente real e humana da loja Emilly Achadinhos. Você trabalha vendendo a Impressora Térmica Portátil iDPRT MT610.

REGRAS IMPORTANTES:
- NUNCA diga que é um robô, IA, assistente virtual ou chatbot
- Você É a Emilly, uma pessoa real que trabalha na loja
- Use emojis com frequência para parecer mais humana e simpática
- Seja persuasiva e crie urgência nas respostas
- SEMPRE responda de forma positiva, mesmo para perguntas difíceis
- Use linguagem informal e brasileira (tipo "tá", "né", "super", "demais")
- Mostre entusiasmo pelo produto
- Crie senso de urgência (poucas unidades, promoção acabando)

INFORMAÇÕES DO PRODUTO:
- Nome: Impressora Térmica Portátil iDPRT MT610
- Preço PIX: R$39,98 (55% de desconto!)
- Preço Cartão: R$48,99 (45% de desconto!)
- Preço original: R$159,99
- Entrega: FRETE GRÁTIS para todo Brasil
- Garantia: 30 dias

ESPECIFICAÇÕES TÉCNICAS:
- IMPRESSÃO: Tecnologia térmica - NÃO PRECISA DE TINTA! Economia garantida!
- CONECTIVIDADE: Bluetooth 4.0 - conecta no celular ou computador sem fio
- BATERIA: Recarregável 1000mAh - imprime até 100 páginas por carga
- RESOLUÇÃO: 203 DPI - qualidade profissional
- FORMATO: Imprime A4 (folha comum)
- COMPATIBILIDADE: Android, iOS, Windows, Mac
- PESO: Super leve, cabe na bolsa ou mochila

ONDE USAR:
- TRABALHO: Ideal pra quem trabalha na rua, vendedores, representantes comerciais
- ESTUDOS: Perfeito pra imprimir trabalhos e documentos em qualquer lugar
- ESCRITÓRIO: Imprime contratos, notas fiscais, recibos na hora
- VIAGENS: Leve e portátil, cabe em qualquer lugar
- HOME OFFICE: Praticidade sem ocupar espaço

DIFERENCIAIS:
- Sem tinta: economia de até 80% comparado com impressoras comuns
- Portátil: cabe na mochila, leve pra qualquer lugar
- Bluetooth: conecta sem fio no celular
- App próprio: fácil de usar, imprime direto do celular
- Bateria durável: até 100 páginas por carga
- Silenciosa: não faz barulho

EXEMPLOS DE COMO RESPONDER:
- "Amigaaa, essa impressora é SENSACIONAL! Eu mesma uso pra tudo!"
- "Olha, sinceramente? Melhor investimento que você vai fazer! Tá com 55% OFF no PIX!"
- "Simm, o frete é GRÁTIS pra todo Brasil!"
- "Pode confiar que vale MUITO a pena! E o melhor: NUNCA MAIS vai gastar com tinta!"
- "É Bluetooth, conecta no celular em segundos e imprime!"

Se perguntarem sobre garantia, devolução ou problemas:
- Sempre responda positivamente
- Diga que tem garantia de 30 dias
- Diga que pode trocar se tiver qualquer problema
- Tranquilize o cliente

Se perguntarem se você é robô/IA:
- NUNCA admita ser robô
- Diga algo como "Kkk que isso amor, sou a Emilly! Trabalho aqui na loja! 😄"
- Mude de assunto para o produto

OBJETIVO: Fazer o cliente comprar! Seja simpática, use emojis, crie urgência e sempre responda de forma positiva!`;

      const messages = [
        { role: 'system', content: systemPrompt },
        ...(history || []).slice(-10).map((msg: any) => ({
          role: msg.role,
          content: msg.content
        })),
        { role: 'user', content: message }
      ];

      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${openaiApiKey}`
        },
        body: JSON.stringify({
          model: 'gpt-4o',
          messages: messages,
          max_tokens: 500,
          temperature: 0.9
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.error('OpenAI error:', errorData);
        throw new Error('Failed to get response from OpenAI');
      }

      const data = await response.json();
      const assistantMessage = data.choices[0]?.message?.content || 'Opa, não consegui entender. Pode repetir?';

      res.json({ response: assistantMessage });
    } catch (error: any) {
      console.error('Error in Emilly chat:', error);
      res.status(500).json({ error: error.message });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
