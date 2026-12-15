const TIME_ZONE = 'America/Sao_Paulo';

export const formatShortDate = (iso: string) => new Date(iso).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short', timeZone: TIME_ZONE });

export const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: TIME_ZONE });

export const formatNumber = (value: number) => value.toLocaleString('pt-BR');
