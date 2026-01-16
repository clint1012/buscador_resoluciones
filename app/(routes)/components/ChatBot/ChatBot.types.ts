export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  resolucion?: {
    id: number;
    numero: string;
    sumilla: string;
  };
}

export interface ChatBotProps {
  resolucionId?: number;
  resolucionNumero?: string;
  isOpen: boolean;
  onClose: () => void;
}
