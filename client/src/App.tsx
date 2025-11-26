import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import LandingPage from "@/pages/LandingPage";
import CheckoutPage from "@/pages/CheckoutPage";
import PaymentCardPage from "@/pages/PaymentCardPage";
import PaymentPixPage from "@/pages/PaymentPixPage";
import CheckoutSuccessPage from "@/pages/CheckoutSuccessPage";
import UpsellPage from "@/pages/UpsellPage";
import DownsellPage from "@/pages/DownsellPage";
import ThankYouPage from "@/pages/ThankYouPage";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      <Route path="/" component={LandingPage} />
      <Route path="/checkout" component={CheckoutPage} />
      <Route path="/pagamento/cartao" component={PaymentCardPage} />
      <Route path="/pagamento/pix" component={PaymentPixPage} />
      <Route path="/checkout/success" component={CheckoutSuccessPage} />
      <Route path="/oferta/garrafa" component={UpsellPage} />
      <Route path="/oferta/ebook" component={DownsellPage} />
      <Route path="/obrigado" component={ThankYouPage} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
