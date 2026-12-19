/**
 * Database types matching supabase/migrations.
 * Regenerate with: npx supabase gen types typescript --linked > src/types/database.ts
 */

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      managers: {
        Row: { user_id: string; created_at: string };
        Insert: { user_id: string; created_at?: string };
        Update: { user_id?: string; created_at?: string };
        Relationships: [];
      };
      categories: {
        Row: {
          id: string;
          name: string;
          slug: string;
          description: string | null;
          cover_public_id: string | null;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          description?: string | null;
          cover_public_id?: string | null;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          slug?: string;
          description?: string | null;
          cover_public_id?: string | null;
          sort_order?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      products: {
        Row: {
          id: string;
          name: string;
          slug: string;
          short_description: string;
          description: string;
          category_id: string | null;
          price: number | null;
          is_featured: boolean;
          is_published: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          short_description?: string;
          description?: string;
          category_id?: string | null;
          price?: number | null;
          is_featured?: boolean;
          is_published?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          slug?: string;
          short_description?: string;
          description?: string;
          category_id?: string | null;
          price?: number | null;
          is_featured?: boolean;
          is_published?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey";
            columns: ["category_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id"];
          },
        ];
      };
      product_images: {
        Row: {
          id: string;
          product_id: string;
          public_id: string;
          width: number | null;
          height: number | null;
          format: string | null;
          bytes: number | null;
          alt_text: string;
          sort_order: number;
          is_primary: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          product_id: string;
          public_id: string;
          width?: number | null;
          height?: number | null;
          format?: string | null;
          bytes?: number | null;
          alt_text?: string;
          sort_order?: number;
          is_primary?: boolean;
          created_at?: string;
        };
        Update: {
          id?: string;
          product_id?: string;
          public_id?: string;
          width?: number | null;
          height?: number | null;
          format?: string | null;
          bytes?: number | null;
          alt_text?: string;
          sort_order?: number;
          is_primary?: boolean;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "product_images_product_id_fkey";
            columns: ["product_id"];
            isOneToOne: false;
            referencedRelation: "products";
            referencedColumns: ["id"];
          },
        ];
      };
      gallery_images: {
        Row: {
          id: string;
          public_id: string;
          width: number | null;
          height: number | null;
          format: string | null;
          bytes: number | null;
          title: string;
          label: string;
          sort_order: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          public_id: string;
          width?: number | null;
          height?: number | null;
          format?: string | null;
          bytes?: number | null;
          title?: string;
          label?: string;
          sort_order?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          public_id?: string;
          width?: number | null;
          height?: number | null;
          format?: string | null;
          bytes?: number | null;
          title?: string;
          label?: string;
          sort_order?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      site_settings: {
        Row: {
          id: boolean;
          site_name: string;
          tagline: string;
          description: string;
          whatsapp_number: string;
          contact_email: string;
          contact_phone: string;
          contact_address: string;
          instagram_url: string;
          tiktok_url: string;
          facebook_url: string;
          bank_details: string;
          currency: string;
          locale: string;
          business_hours: Json;
          updated_at: string;
        };
        Insert: {
          id?: boolean;
          site_name?: string;
          tagline?: string;
          description?: string;
          whatsapp_number?: string;
          contact_email?: string;
          contact_phone?: string;
          contact_address?: string;
          instagram_url?: string;
          tiktok_url?: string;
          facebook_url?: string;
          bank_details?: string;
          currency?: string;
          locale?: string;
          business_hours?: Json;
          updated_at?: string;
        };
        Update: {
          id?: boolean;
          site_name?: string;
          tagline?: string;
          description?: string;
          whatsapp_number?: string;
          contact_email?: string;
          contact_phone?: string;
          contact_address?: string;
          instagram_url?: string;
          tiktok_url?: string;
          facebook_url?: string;
          bank_details?: string;
          currency?: string;
          locale?: string;
          business_hours?: Json;
          updated_at?: string;
        };
        Relationships: [];
      };
      orders: {
        Row: {
          id: string;
          order_number: number;
          status: string;
          customer_name: string;
          phone: string;
          email: string;
          city: string;
          address: string;
          notes: string;
          payment_method: string;
          currency: string;
          total: number | null;
          manager_notes: string;
          created_at: string;
          updated_at: string;
        };
        Insert: { [_ in never]: never };
        Update: {
          status?: string;
          manager_notes?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      order_items: {
        Row: {
          id: string;
          order_id: string;
          product_id: string | null;
          product_name: string;
          product_slug: string;
          unit_price: number | null;
          quantity: number;
          sort_order: number;
        };
        Insert: { [_ in never]: never };
        Update: { [_ in never]: never };
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      is_manager: { Args: Record<string, never>; Returns: boolean };
      set_primary_product_image: { Args: { p_image_id: string }; Returns: undefined };
      reorder_gallery_images: { Args: { p_image_ids: string[] }; Returns: undefined };
      place_order: {
        Args: {
          p_customer_name: string;
          p_phone: string;
          p_email: string;
          p_city: string;
          p_address: string;
          p_notes: string;
          p_payment_method: string;
          p_items: Json;
        };
        Returns: number;
      };
      reorder_product_images: {
        Args: { p_product_id: string; p_image_ids: string[] };
        Returns: undefined;
      };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};

export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];
