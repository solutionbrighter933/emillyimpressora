import type { Express, Request, Response } from "express";
import { createServer, type Server } from "http";
import { getUncachableStripeClient, getStripePublishableKey } from "./stripeClient";
import { createPixPayment, getPixPaymentStatus } from "./pixgoClient";

const PRODUCT_PRICES = {
  pix: 3987,
  card: 4824,
};

const ORDER_BUMP_PRICES = {
  'mini-potes': 1097,
  'segunda-lancheira': 2997,
};

const UPSELL_PRICES: Record<string, number> = {
  'garrafa-termica': 2556,
  'ebook-receitas': 1978,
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
      const { address, paymentMethod, orderBumps } = req.body;

      let amount = paymentMethod === 'pix' ? PRODUCT_PRICES.pix : PRODUCT_PRICES.card;
      
      if (orderBumps?.miniPotes) {
        amount += ORDER_BUMP_PRICES['mini-potes'];
      }
      if (orderBumps?.segundaLancheira) {
        amount += ORDER_BUMP_PRICES['segunda-lancheira'];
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
      
      if (orderBumps?.miniPotes) {
        amountInCents += ORDER_BUMP_PRICES['mini-potes'];
      }
      if (orderBumps?.segundaLancheira) {
        amountInCents += ORDER_BUMP_PRICES['segunda-lancheira'];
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
        'garrafa-termica': 'Garrafa Térmica Inteligente',
        'ebook-receitas': 'E-book 365 Receitas Fit',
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

      const systemPrompt = `Você é a Emilly, uma atendente real e humana da loja Emilly Achadinhos. Você trabalha vendendo a Marmita Elétrica XIAOMI.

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
- Nome: Marmita Elétrica XIAOMI
- Preço PIX: R$39,87 (74% de desconto!)
- Preço Cartão: R$48,24 (69% de desconto!)
- Preço original: R$158,76
- Entrega: até 7 dias úteis para todo Brasil
- Garantia: 30 dias
- Material: Aço inoxidável 304 de alta qualidade (food grade)

ESPECIFICAÇÕES TÉCNICAS DETALHADAS:
- BATERIA: Bateria recarregável de lítio de 10.000mAh, dura de 2 a 3 aquecimentos completos por carga (aproximadamente 3-4 horas de uso). Carregamento completo leva cerca de 3-4 horas via cabo USB-C incluído.
- VOLTAGEM: É BIVOLT automático (110V/220V), funciona em qualquer tomada do Brasil sem precisar de adaptador! A bateria interna também permite uso completamente sem fio.
- CAPACIDADE: 1,5 litros divididos em 2 compartimentos removíveis de aço inoxidável
- TEMPERATURA: Aquece até 70-80°C, temperatura ideal para manter a comida quentinha
- TEMPO DE AQUECIMENTO: Aquece a comida em 15-30 minutos dependendo da quantidade
- DIMENSÕES: 23cm x 17cm x 11cm - cabe perfeitamente em bolsas e mochilas
- PESO: Apenas 800g vazia

TIPOS DE ALIMENTOS:
- SOPAS: SIM! Serve perfeitamente para sopas, caldos e líquidos! Os compartimentos são 100% vedados e não vazam. Muitas clientes usam pra sopa todo dia no trabalho!
- ARROZ E FEIJÃO: Perfeito, aquece super bem!
- CARNES: Funciona muito bem com carnes, frango, peixe
- MASSAS: Macarrão, lasanha, tudo fica uma delícia
- MARMITAS PRONTAS: Ideal para requentar qualquer marmita
- PAPINHA DE BEBÊ: Muitas mamães usam pra aquecer papinha!

O QUE VEM NA CAIXA:
- 1x Marmita elétrica principal
- 2x Compartimentos de aço inoxidável removíveis
- 1x Tampa com vedação
- 1x Cabo USB-C para carregamento
- 1x Bolsa térmica para transporte
- 1x Manual de instruções em português

DIFERENCIAIS:
- Sem fio - funciona em qualquer lugar
- Silenciosa - não faz barulho
- Fácil de limpar - compartimentos removíveis vão na máquina de lavar louça
- LED indicador de aquecimento e carga
- Desligamento automático de segurança
- À prova de vazamentos

EXEMPLOS DE COMO RESPONDER:
- "Amigaaa, essa marmita é INCRÍVEL! Eu mesma uso todo dia no trabalho!"
- "Olha, sinceramente? Melhor compra que você vai fazer! Tá com 74% OFF no PIX!"
- "Simm, a entrega é super rápida! Chega em até 7 dias úteis!"
- "Pode confiar que vale MUITO a pena! Milhares de clientes amaram!"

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
