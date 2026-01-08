declare global {
  interface Window {
    fbq: (...args: any[]) => void;
  }
}

export const META_PIXEL_ID = '1407147704078227';

export const trackPageView = () => {
  if (typeof window !== 'undefined' && window.fbq) {
    window.fbq('track', 'PageView');
  }
};

export const trackViewContent = (contentName: string, contentId: string, value: number) => {
  if (typeof window !== 'undefined' && window.fbq) {
    window.fbq('track', 'ViewContent', {
      content_name: contentName,
      content_ids: [contentId],
      content_type: 'product',
      value: value,
      currency: 'BRL',
    });
  }
};

export const trackAddToCart = (contentName: string, contentId: string, value: number) => {
  if (typeof window !== 'undefined' && window.fbq) {
    window.fbq('track', 'AddToCart', {
      content_name: contentName,
      content_ids: [contentId],
      content_type: 'product',
      value: value,
      currency: 'BRL',
    });
  }
};

export const trackInitiateCheckout = (value: number, numItems: number = 1) => {
  if (typeof window !== 'undefined' && window.fbq) {
    window.fbq('track', 'InitiateCheckout', {
      value: value,
      currency: 'BRL',
      num_items: numItems,
    });
  }
};

export const trackAddPaymentInfo = (paymentMethod: string) => {
  if (typeof window !== 'undefined' && window.fbq) {
    window.fbq('track', 'AddPaymentInfo', {
      content_category: paymentMethod,
    });
  }
};

export const trackPurchase = (value: number, options: { eventID?: string, contentId?: string, contentName?: string } = {}) => {
  if (typeof window !== 'undefined' && window.fbq) {
    const { 
      eventID, 
      contentId = 'impressora_termica', 
      contentName = 'iDPRT MT610 - Impressora Térmica Inkless' 
    } = options;
    
    window.fbq('track', 'Purchase', {
      value: value,
      currency: 'BRL',
      content_ids: [contentId],
      content_name: contentName,
      content_type: 'product',
      num_items: 1,
    }, eventID ? { eventID } : undefined);
  }
};

export const trackUpsellPurchase = (value: number, contentId: string, contentName: string) => {
  if (typeof window !== 'undefined' && window.fbq) {
    window.fbq('track', 'Purchase', {
      value: value,
      currency: 'BRL',
      content_ids: [contentId],
      content_name: contentName,
      content_type: 'product',
      num_items: 1,
      order_type: 'upsell',
    });
  }
};

export const trackLead = () => {
  if (typeof window !== 'undefined' && window.fbq) {
    window.fbq('track', 'Lead');
  }
};

export const trackCompleteRegistration = () => {
  if (typeof window !== 'undefined' && window.fbq) {
    window.fbq('track', 'CompleteRegistration');
  }
};
