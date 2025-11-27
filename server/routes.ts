import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { getUncachableStripeClient, getStripePublishableKey } from "./stripeClient";
import { createPixPayment, getPixPaymentStatus } from "./pixgoClient";

const PRODUCT_PRICES = {
  pix: 1997,
  card: 2746,
};

const ORDER_BUMP_PRICES = {
  'refil-esponja': 990,
  'dois-esfregoes': 1999,
};

const UPSELL_PRICES: Record<string, number> = {
  'robo-aspirador': 3999,
};

const PRODUCT_NAME = 'Mini Esfregão Portátil High Tech';
const PRODUCT_DESCRIPTION = 'Esfregão portátil com mecanismo de auto-secagem push-pull';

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
      const { address, paymentMethod, orderBumps } = req.body;

      let amount = paymentMethod === 'pix' ? PRODUCT_PRICES.pix : PRODUCT_PRICES.card;
      
      if (orderBumps?.refilEsponja) {
        amount += ORDER_BUMP_PRICES['refil-esponja'];
      }
      if (orderBumps?.doisEsfregoes) {
        amount += ORDER_BUMP_PRICES['dois-esfregoes'];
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
          orderBumps: JSON.stringify(orderBumps || {}),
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
      const { orderBumps } = req.body;
      const externalId = `alimosty_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      let amountInCents = PRODUCT_PRICES.pix;
      
      if (orderBumps?.refilEsponja) {
        amountInCents += ORDER_BUMP_PRICES['refil-esponja'];
      }
      if (orderBumps?.doisEsfregoes) {
        amountInCents += ORDER_BUMP_PRICES['dois-esfregoes'];
      }
      
      const amountInReais = amountInCents / 100;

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
        totalAmount: amountInCents,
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

  app.post('/api/pix/create-upsell', async (req: Request, res: Response) => {
    try {
      const { product } = req.body;

      if (!product) {
        return res.status(400).json({ error: 'Product is required' });
      }

      const priceInCents = UPSELL_PRICES[product];
      if (!priceInCents) {
        return res.status(400).json({ error: 'Invalid product' });
      }

      const externalId = `upsell_${product}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      const productNames: Record<string, string> = {
        'robo-aspirador': 'Robô Aspirador Sweeping Robot',
      };

      const amountInReais = priceInCents / 100;

      const result = await createPixPayment({
        amount: amountInReais,
        description: productNames[product] || 'Produto Adicional',
        external_id: externalId,
      });

      if (!result.success || !result.data) {
        console.error('PixGo upsell error:', result);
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
      console.error('Error creating upsell PIX payment:', error);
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
