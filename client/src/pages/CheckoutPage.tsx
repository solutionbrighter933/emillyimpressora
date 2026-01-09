import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { 
  ArrowLeft, 
  CreditCard, 
  MapPin, 
  Check,
  ShieldCheck,
  Truck,
  Lock,
  Gift,
  Plus,
  Zap
} from "lucide-react";
import { SiPix } from "react-icons/si";
import { useLocation } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { trackInitiateCheckout, trackAddPaymentInfo } from "@/lib/metaPixel";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
  FormActivity,
  FormDescription,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import productImage from "@assets/impressora6_1764205491632.png";
import pagSeguroLogo from "@assets/ijoij_1764039262094.png";
import bundleImage from "@assets/orderbump1_1764208176686.png";
import mercadoEnviosLogo from "@assets/integracionesrubro-mercadoenvios_1766350260766.png";

const ORDER_BUMP = {
  id: 'kit-completo',
  title: 'Kit Completo Profissional',
  description: 'Rolo de Papel Térmico A4 (50 folhas) + Mini Power Bank Portátil + Estojo de Proteção Premium',
  price: 19.99,
};

const brazilianStates = [
  "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA",
  "MT", "MS", "MG", "PA", "PB", "PR", "PE", "PI", "RJ", "RN",
  "RS", "RO", "RR", "SC", "SP", "SE", "TO"
];

const addressSchema = z.object({
  nome: z.string().min(2, "Digite seu nome completo"),
  email: z.string().email("Digite um email válido"),
  telefone: z.string().min(10, "Digite um telefone válido").max(15, "Telefone inválido"),
  estado: z.string().min(1, "Selecione o estado"),
  cidade: z.string().min(2, "Digite a cidade"),
  bairro: z.string().min(2, "Digite o bairro"),
  rua: z.string().min(3, "Digite a rua"),
  numero: z.string().min(1, "Digite o número"),
  complemento: z.string().optional(),
  cep: z.string().min(8, "Digite o CEP").max(9, "CEP inválido"),
});

type AddressFormData = z.infer<typeof addressSchema>;

export default function CheckoutPage() {
  const [, navigate] = useLocation();
  const [paymentMethod, setPaymentMethod] = useState<"pix" | "card">("pix");
  const [orderBump, setOrderBump] = useState(false);

  const basePrice = paymentMethod === 'pix' ? 39.98 : 48.99;
  const orderBumpTotal = orderBump ? ORDER_BUMP.price : 0;
  const totalPrice = basePrice + orderBumpTotal;

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  useEffect(() => {
    trackInitiateCheckout(totalPrice, 1);
  }, [paymentMethod, orderBump]);

  const form = useForm<AddressFormData>({
    resolver: zodResolver(addressSchema),
    defaultValues: {
      nome: "",
      email: "",
      telefone: "",
      estado: "",
      cidade: "",
      bairro: "",
      rua: "",
      numero: "",
      complemento: "",
      cep: "",
    },
  });

  const onSubmit = (data: AddressFormData) => {
    sessionStorage.setItem('checkoutAddress', JSON.stringify(data));
    sessionStorage.setItem('checkoutPaymentMethod', paymentMethod);
    sessionStorage.setItem('checkoutOrderBump', JSON.stringify(orderBump));
    sessionStorage.setItem('checkoutTotal', totalPrice.toFixed(2));
    trackAddPaymentInfo(paymentMethod === 'pix' ? 'PIX' : 'Credit Card');
    if (paymentMethod === "pix") {
      navigate("/pagamento/pix");
    } else {
      navigate("/pagamento/cartao");
    }
  };

  return (
    <div className="min-h-screen bg-background overflow-x-hidden">
      {/* Banner de Entrega Full */}
      <div className="relative bg-[#FFE600] py-3 px-4 shadow-lg border-b border-black/5 overflow-hidden">
        <div 
          className="absolute inset-0 opacity-40 pointer-events-none"
          style={{
            background: 'linear-gradient(90deg, #FFE600, #FFCC00, #FFE600)',
            backgroundSize: '200% 100%',
            animation: 'gradientShift 3s infinite linear'
          }}
        />
        <style>{`
          @keyframes gradientShift {
            0% { background-position: 0% 50%; }
            50% { background-position: 100% 50%; }
            100% { background-position: 0% 50%; }
          }
        `}</style>
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-4 relative z-10">
            <div className="flex items-center gap-3">
            <div className="bg-[#2D3277] p-1.5 rounded-full shadow-md animate-bounce">
              <Zap className="w-4 h-4 text-white fill-white" />
            </div>
            <div className="font-['Montserrat']">
              <p className="font-extrabold text-sm sm:text-base leading-tight bg-gradient-to-b from-[#111111] to-[#666666] bg-clip-text text-transparent">
                1 dia útil! Entrega Full com Parceria Mercado Livre Envios
              </p>
            </div>
          </div>
          <div className="flex-shrink-0 relative group">
            <div className="absolute inset-0 bg-white blur-xl rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-1000" />
            <div className="absolute inset-0 bg-white/60 blur-lg rounded-full pointer-events-none" />
            <img 
              src={mercadoEnviosLogo} 
              alt="Mercado Envios" 
              className="h-9 sm:h-11 w-auto drop-shadow-sm relative z-10" 
            />
          </div>
        </div>
      </div>

      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-pink-500/10 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10 w-full max-w-4xl mx-auto px-4 py-8">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6"
        >
          <Button
            variant="ghost"
            onClick={() => navigate("/")}
            className="mb-4"
            data-testid="button-back"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Voltar
          </Button>

          <div className="text-center mb-6">
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-2">
              Finalizar <span className="gradient-text">Compra</span>
            </h1>
            <p className="text-muted-foreground text-sm sm:text-base">
              Preencha seus dados para receber sua Impressora Térmica
            </p>
          </div>
        </motion.div>

        <div className="flex flex-col lg:grid lg:grid-cols-3 gap-6">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
            className="lg:col-span-2 order-2 lg:order-1"
          >
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <Card>
                  <CardHeader className="pb-4">
                    <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                      <ShieldCheck className="w-5 h-5 text-green-400 flex-shrink-0" />
                      Seus Dados
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <FormField
                      control={form.control}
                      name="nome"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm">Nome Completo</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="Seu nome completo" 
                              {...field}
                              data-testid="input-nome"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm">E-mail</FormLabel>
                          <FormControl>
                            <Input 
                              type="email"
                              placeholder="seu@email.com" 
                              {...field}
                              data-testid="input-email"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="telefone"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm">Telefone (WhatsApp)</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="(99) 99999-9999" 
                              {...field}
                              onChange={(e) => {
                                let value = e.target.value.replace(/\D/g, '');
                                if (value.length > 11) value = value.slice(0, 11);
                                if (value.length > 0) {
                                  if (value.length <= 2) {
                                    value = `(${value}`;
                                  } else if (value.length <= 7) {
                                    value = `(${value.slice(0, 2)}) ${value.slice(2)}`;
                                  } else {
                                    value = `(${value.slice(0, 2)}) ${value.slice(2, 7)}-${value.slice(7)}`;
                                  }
                                }
                                field.onChange(value);
                              }}
                              data-testid="input-telefone"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-4">
                    <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                      <MapPin className="w-5 h-5 text-purple-400 flex-shrink-0" />
                      Endereço de Entrega
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <FormField
                        control={form.control}
                        name="cep"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-sm">CEP</FormLabel>
                            <FormControl>
                              <Input 
                                placeholder="00000-000" 
                                {...field}
                                data-testid="input-cep"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="estado"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-sm">Estado</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger data-testid="select-estado">
                                  <SelectValue placeholder="UF" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {brazilianStates.map((state) => (
                                  <SelectItem key={state} value={state}>
                                    {state}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <FormField
                      control={form.control}
                      name="cidade"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm">Cidade</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="Sua cidade" 
                              {...field}
                              data-testid="input-cidade"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="bairro"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm">Bairro</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="Seu bairro" 
                              {...field}
                              data-testid="input-bairro"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="rua"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="text-sm">Rua</FormLabel>
                          <FormControl>
                            <Input 
                              placeholder="Nome da rua" 
                              {...field}
                              data-testid="input-rua"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="grid grid-cols-2 gap-3">
                      <FormField
                        control={form.control}
                        name="numero"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-sm">Número</FormLabel>
                            <FormControl>
                              <Input 
                                placeholder="Nº" 
                                {...field}
                                data-testid="input-numero"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="complemento"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="text-sm">Complemento</FormLabel>
                            <FormControl>
                              <Input 
                                placeholder="Apto, Bloco" 
                                {...field}
                                data-testid="input-complemento"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    {form.watch("cep") && form.watch("estado") && form.watch("cidade") && form.watch("bairro") && form.watch("rua") && form.watch("numero") && (
                      <div className="mt-4 p-3 rounded-lg bg-green-500/10 border border-green-500/30">
                        <p className="text-sm text-green-400 font-medium text-center flex items-center justify-center gap-2">
                          <Truck className="w-4 h-4" />
                          Seu produto chegará em até 1 dia útil!
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="pb-4">
                    <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                      <CreditCard className="w-5 h-5 text-pink-400 flex-shrink-0" />
                      Forma de Pagamento
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <RadioGroup
                      value={paymentMethod}
                      onValueChange={(value) => setPaymentMethod(value as "pix" | "card")}
                      className="space-y-3"
                    >
                      <label
                        htmlFor="pix"
                        className={`relative flex rounded-lg border p-3 sm:p-4 cursor-pointer transition-all ${
                          paymentMethod === "pix"
                            ? "border-green-500 bg-green-500/10"
                            : "border-border hover:border-muted-foreground/50"
                        }`}
                        data-testid="payment-pix"
                      >
                        <div className="flex items-start gap-3 w-full">
                          <RadioGroupItem value="pix" id="pix" className="mt-1" />
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2 mb-1">
                              <SiPix className="w-4 h-4 text-green-400 flex-shrink-0" />
                              <span className="font-semibold text-sm sm:text-base">
                                PIX
                              </span>
                              <Badge className="bg-green-500/20 text-green-400 border-green-500/50 text-xs">
                                55% OFF
                              </Badge>
                            </div>
                            <p className="text-xs sm:text-sm text-muted-foreground">
                              Aprovação instantânea
                            </p>
                          </div>
                          <div className="text-right flex-shrink-0">
                            <p className="text-xs text-muted-foreground line-through">R$159,99</p>
                            <p className="text-lg sm:text-xl font-bold text-green-400">R$39,98</p>
                          </div>
                        </div>
                        {paymentMethod === "pix" && (
                          <div className="absolute top-2 right-2">
                            <Check className="w-4 h-4 text-green-400" />
                          </div>
                        )}
                      </label>

                      <label
                        htmlFor="card"
                        className={`relative flex rounded-lg border p-3 sm:p-4 cursor-pointer transition-all ${
                          paymentMethod === "card"
                            ? "border-purple-500 bg-purple-500/10"
                            : "border-border hover:border-muted-foreground/50"
                        }`}
                        data-testid="payment-card"
                      >
                        <div className="flex items-start gap-3 w-full">
                          <RadioGroupItem value="card" id="card" className="mt-1" />
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2 mb-1">
                              <CreditCard className="w-4 h-4 text-purple-400 flex-shrink-0" />
                              <span className="font-semibold text-sm sm:text-base">
                                Cartão
                              </span>
                              <Badge className="bg-purple-500/20 text-purple-400 border-purple-500/50 text-xs">
                                45% OFF
                              </Badge>
                            </div>
                            <p className="text-xs sm:text-sm text-muted-foreground">
                              Crédito ou Débito - À vista
                            </p>
                          </div>
                          <div className="text-right flex-shrink-0">
                            <p className="text-xs text-muted-foreground line-through">R$159,99</p>
                            <p className="text-lg sm:text-xl font-bold text-purple-400">R$48,99</p>
                          </div>
                        </div>
                        {paymentMethod === "card" && (
                          <div className="absolute top-2 right-2">
                            <Check className="w-4 h-4 text-purple-400" />
                          </div>
                        )}
                      </label>
                    </RadioGroup>
                  </CardContent>
                </Card>

                <Card className="border-2 border-dashed border-orange-500/50 bg-gradient-to-r from-orange-500/10 to-amber-500/10">
                  <CardHeader className="pb-2">
                    <CardTitle className="flex items-center gap-2 text-base sm:text-lg text-orange-400">
                      <Gift className="w-5 h-5 flex-shrink-0" />
                      Oferta Especial
                    </CardTitle>
                    <p className="text-xs text-muted-foreground">Adicione ao seu pedido com desconto exclusivo!</p>
                  </CardHeader>
                  <CardContent>
                    <label
                      className={`relative flex flex-col rounded-lg border-2 p-3 cursor-pointer transition-all ${
                        orderBump
                          ? "border-orange-500 bg-orange-500/10"
                          : "border-border hover:border-orange-500/50"
                      }`}
                      data-testid="orderbump-kit-completo"
                    >
                      <div className="flex items-start gap-3 w-full mb-3">
                        <Checkbox
                          checked={orderBump}
                          onCheckedChange={(checked) => setOrderBump(checked as boolean)}
                          className="mt-1 border-orange-500 data-[state=checked]:bg-orange-500"
                        />
                        <img 
                          src={bundleImage} 
                          alt="Kit Completo Profissional" 
                          className="w-full max-w-[250px] h-auto object-cover rounded-lg mx-auto"
                        />
                      </div>
                      <div className="pl-7">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <Plus className="w-4 h-4 text-orange-400 flex-shrink-0" />
                          <span className="font-semibold text-sm">
                            {ORDER_BUMP.title}
                          </span>
                          <Badge className="bg-orange-500/20 text-orange-400 border-orange-500/50 text-xs">
                            SUPER COMBO
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground mb-2">
                          {ORDER_BUMP.description}
                        </p>
                        <p className="text-lg font-bold text-orange-400">
                          +R${ORDER_BUMP.price.toFixed(2).replace('.', ',')}
                        </p>
                      </div>
                      {orderBump && (
                        <div className="absolute top-2 right-2">
                          <Check className="w-4 h-4 text-orange-400" />
                        </div>
                      )}
                    </label>
                  </CardContent>
                </Card>

                <Button
                  type="submit"
                  size="lg"
                  className="w-full gradient-bg glow-effect text-white font-bold py-6 text-base sm:text-lg hover:scale-[1.02] transition-transform"
                  data-testid="button-continue"
                >
                  <Lock className="w-5 h-5 mr-2" />
                  Continuar para Pagamento
                </Button>

                <div className="flex items-center justify-center gap-2 mt-4 text-muted-foreground">
                  <ShieldCheck className="w-5 h-5 text-green-400" />
                  <span className="text-sm">Pagamento 100% seguro via SSL Verificado</span>
                </div>

                <div className="flex justify-center mt-4">
                  <div className="relative">
                    <div className="absolute inset-0 bg-white/40 rounded-lg blur-xl animate-pulse" />
                    <img 
                      src={pagSeguroLogo} 
                      alt="PagSeguro - Pagamento Seguro" 
                      className="relative h-10 sm:h-12 object-contain"
                    />
                  </div>
                </div>
              </form>
            </Form>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.2 }}
            className="space-y-4 order-1 lg:order-2"
          >
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base sm:text-lg">Resumo do Pedido</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex gap-3">
                  <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-lg bg-gradient-to-br from-purple-500/20 to-pink-500/20 flex items-center justify-center flex-shrink-0 overflow-hidden">
                    <img 
                      src={productImage} 
                      alt="Impressora Térmica Portátil" 
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm">Impressora Térmica Portátil</p>
                    <p className="text-xs text-muted-foreground truncate">
                      iDPRT MT610 - Inkless
                    </p>
                    <p className="text-xs text-muted-foreground">Qtd: 1</p>
                  </div>
                </div>

                <div className="border-t border-border pt-3 space-y-2">
                  <div className="flex justify-between text-sm gap-2">
                    <span className="text-muted-foreground">Impressora Térmica</span>
                    <span className="text-foreground">
                      R${basePrice.toFixed(2).replace('.', ',')}
                    </span>
                  </div>
                  {orderBump && (
                    <div className="flex justify-between text-sm gap-2">
                      <span className="text-orange-400">+ Kit Completo</span>
                      <span className="text-orange-400">
                        R${ORDER_BUMP.price.toFixed(2).replace('.', ',')}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between text-sm gap-2">
                    <span className="text-muted-foreground">Frete</span>
                    <span className="text-green-400">Grátis</span>
                  </div>
                  <div className="border-t border-border pt-2 flex justify-between font-bold gap-2">
                    <span>Total</span>
                    <span className="gradient-text text-lg sm:text-xl">
                      R${totalPrice.toFixed(2).replace('.', ',')}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-card/50">
              <CardContent className="pt-4 space-y-2">
                <div className="flex items-center gap-2 text-xs sm:text-sm">
                  <ShieldCheck className="w-4 h-4 text-green-400 flex-shrink-0" />
                  <span className="text-muted-foreground">Compra 100% segura</span>
                </div>
                <div className="flex items-center gap-2 text-xs sm:text-sm">
                  <Truck className="w-4 h-4 text-blue-400 flex-shrink-0" />
                  <span className="text-muted-foreground">Frete grátis para todo Brasil</span>
                </div>
                <div className="flex items-center gap-2 text-xs sm:text-sm">
                  <Lock className="w-4 h-4 text-purple-400 flex-shrink-0" />
                  <span className="text-muted-foreground">Dados criptografados</span>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
