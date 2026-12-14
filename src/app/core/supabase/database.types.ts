export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: { id: string; full_name: string; class_name: string | null; avatar_url: string | null; role: 'student' | 'admin'; created_at: string };
        Insert: { id: string; full_name: string; class_name?: string | null; avatar_url?: string | null; role?: 'student' | 'admin'; created_at?: string };
        Update: { full_name?: string; class_name?: string | null; avatar_url?: string | null; role?: 'student' | 'admin' };
        Relationships: [];
      };
      lessons: {
        Row: { id: string; user_id: string; subject: string; teacher: string | null; room: string | null; starts_at: string; ends_at: string | null; color: string | null; created_at: string };
        Insert: { id?: string; user_id: string; subject: string; teacher?: string | null; room?: string | null; starts_at: string; ends_at?: string | null; color?: string | null; created_at?: string };
        Update: { subject?: string; teacher?: string | null; room?: string | null; starts_at?: string; ends_at?: string | null; color?: string | null };
        Relationships: [];
      };
      assignments: {
        Row: { id: string; user_id: string; subject: string; title: string; description: string | null; due_at: string | null; completed: boolean; created_at: string };
        Insert: { id?: string; user_id: string; subject: string; title: string; description?: string | null; due_at?: string | null; completed?: boolean; created_at?: string };
        Update: { subject?: string; title?: string; description?: string | null; due_at?: string | null; completed?: boolean };
        Relationships: [];
      };
      grades: {
        Row: { id: string; user_id: string; subject: string; value: number; work_type: string | null; received_at: string; created_at: string };
        Insert: { id?: string; user_id: string; subject: string; value: number; work_type?: string | null; received_at: string; created_at?: string };
        Update: { subject?: string; value?: number; work_type?: string | null; received_at?: string };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}

export type Profile = Database['public']['Tables']['profiles']['Row'];
export type Lesson = Database['public']['Tables']['lessons']['Row'];
export type Assignment = Database['public']['Tables']['assignments']['Row'];
export type Grade = Database['public']['Tables']['grades']['Row'];
