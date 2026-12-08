export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      reports: {
        Row: {
          id: string;
          user_id: string;
          category: string;
          title: string;
          period_start: string | null;
          period_end: string | null;
          file_url: string | null;
          file_name: string | null;
          column_mapping: Json;
          summary_metrics: Json;
          row_count: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          category: string;
          title: string;
          period_start?: string | null;
          period_end?: string | null;
          file_url?: string | null;
          file_name?: string | null;
          column_mapping?: Json;
          summary_metrics?: Json;
          row_count?: number;
          created_at?: string;
        };
        Update: {
          category?: string;
          title?: string;
          period_start?: string | null;
          period_end?: string | null;
          file_url?: string | null;
          file_name?: string | null;
          column_mapping?: Json;
          summary_metrics?: Json;
          row_count?: number;
        };
        Relationships: [];
      };
      report_rows: {
        Row: {
          id: string;
          report_id: string;
          row_index: number;
          transaction_date: string | null;
          normalized_data: Json;
          raw_data: Json;
        };
        Insert: {
          id?: string;
          report_id: string;
          row_index: number;
          transaction_date?: string | null;
          normalized_data: Json;
          raw_data: Json;
        };
        Update: {
          transaction_date?: string | null;
          normalized_data?: Json;
          raw_data?: Json;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
