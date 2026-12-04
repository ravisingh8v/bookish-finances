export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      book_members: {
        Row: {
          book_id: string
          id: string
          joined_at: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          book_id: string
          id?: string
          joined_at?: string
          role?: string
          user_id: string
        }
        Update: {
          book_id?: string
          id?: string
          joined_at?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "book_members_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "expense_books"
            referencedColumns: ["id"]
          },
        ]
      }
      categories: {
        Row: {
          book_id: string | null
          color: string
          created_at: string
          created_by: string | null
          icon: string
          id: string
          is_default: boolean
          name: string
        }
        ComputedFields: never
        Insert: {
          book_id?: string | null
          color?: string
          created_at?: string
          created_by?: string | null
          icon?: string
          id?: string
          is_default?: boolean
          name: string
        }
        Update: {
          book_id?: string | null
          color?: string
          created_at?: string
          created_by?: string | null
          icon?: string
          id?: string
          is_default?: boolean
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "categories_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "expense_books"
            referencedColumns: ["id"]
          },
        ]
      }
      debt_activities: {
        Row: {
          actor_id: string | null
          created_at: string
          debt_id: string
          details: NonNullable<Json>
          event_type: string
          id: string
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          created_at?: string
          debt_id: string
          details?: NonNullable<Json>
          event_type: string
          id?: string
        }
        Update: {
          actor_id?: string | null
          created_at?: string
          debt_id?: string
          details?: NonNullable<Json>
          event_type?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "debt_activities_debt_id_fkey"
            columns: ["debt_id"]
            isOneToOne: false
            referencedRelation: "debts"
            referencedColumns: ["id"]
          },
        ]
      }
      debt_installments: {
        Row: {
          amount: number
          debt_id: string
          due_date: string
          id: string
          installment_number: number
          paid_amount: number
          paid_date: string | null
          remaining_amount: number
          status: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          debt_id: string
          due_date: string
          id?: string
          installment_number: number
          paid_amount?: number
          paid_date?: string | null
          remaining_amount: number
          status?: string
        }
        Update: {
          amount?: number
          debt_id?: string
          due_date?: string
          id?: string
          installment_number?: number
          paid_amount?: number
          paid_date?: string | null
          remaining_amount?: number
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "debt_installments_debt_id_fkey"
            columns: ["debt_id"]
            isOneToOne: false
            referencedRelation: "debts"
            referencedColumns: ["id"]
          },
        ]
      }
      debt_loan_details: {
        Row: {
          debt_id: string
          emi_amount: number
          first_emi_date: string
          interest_rate: number
          interest_type: string
          loan_start_date: string | null
          number_of_emis: number
          payment_frequency: string
          principal_amount: number
          processing_fee: number
          processing_fee_percent: number
          total_interest: number
          total_repayable_amount: number
        }
        ComputedFields: never
        Insert: {
          debt_id: string
          emi_amount: number
          first_emi_date: string
          interest_rate?: number
          interest_type?: string
          loan_start_date?: string | null
          number_of_emis: number
          payment_frequency?: string
          principal_amount: number
          processing_fee?: number
          processing_fee_percent?: number
          total_interest?: number
          total_repayable_amount: number
        }
        Update: {
          debt_id?: string
          emi_amount?: number
          first_emi_date?: string
          interest_rate?: number
          interest_type?: string
          loan_start_date?: string | null
          number_of_emis?: number
          payment_frequency?: string
          principal_amount?: number
          processing_fee?: number
          processing_fee_percent?: number
          total_interest?: number
          total_repayable_amount?: number
        }
        Relationships: [
          {
            foreignKeyName: "debt_loan_details_debt_id_fkey"
            columns: ["debt_id"]
            isOneToOne: true
            referencedRelation: "debts"
            referencedColumns: ["id"]
          },
        ]
      }
      debt_payments: {
        Row: {
          added_by: string
          amount: number
          created_at: string
          debt_id: string
          id: string
          installment_id: string | null
          notes: string | null
          payment_date: string
          payment_method: string
          reference_number: string | null
        }
        ComputedFields: never
        Insert: {
          added_by: string
          amount: number
          created_at?: string
          debt_id: string
          id?: string
          installment_id?: string | null
          notes?: string | null
          payment_date?: string
          payment_method?: string
          reference_number?: string | null
        }
        Update: {
          added_by?: string
          amount?: number
          created_at?: string
          debt_id?: string
          id?: string
          installment_id?: string | null
          notes?: string | null
          payment_date?: string
          payment_method?: string
          reference_number?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "debt_payments_debt_id_fkey"
            columns: ["debt_id"]
            isOneToOne: false
            referencedRelation: "debts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "debt_payments_installment_id_fkey"
            columns: ["installment_id"]
            isOneToOne: false
            referencedRelation: "debt_installments"
            referencedColumns: ["id"]
          },
        ]
      }
      debts: {
        Row: {
          counterparty_alias: string | null
          counterparty_email: string | null
          created_at: string
          created_by: string
          creditor_id: string | null
          currency: string
          debt_type: string
          debtor_id: string | null
          description: string
          direction: string
          due_date: string | null
          id: string
          notes: string | null
          paid_amount: number
          remaining_amount: number
          source: string
          status: string
          total_amount: number
          updated_at: string
          is_debt_participant: boolean | null
        }
        ComputedFields: "is_debt_participant"
        Insert: {
          counterparty_alias?: string | null
          counterparty_email?: string | null
          created_at?: string
          created_by: string
          creditor_id?: string | null
          currency?: string
          debt_type: string
          debtor_id?: string | null
          description: string
          direction: string
          due_date?: string | null
          id?: string
          notes?: string | null
          paid_amount?: number
          remaining_amount: number
          source?: string
          status?: string
          total_amount: number
          updated_at?: string
        }
        Update: {
          counterparty_alias?: string | null
          counterparty_email?: string | null
          created_at?: string
          created_by?: string
          creditor_id?: string | null
          currency?: string
          debt_type?: string
          debtor_id?: string | null
          description?: string
          direction?: string
          due_date?: string | null
          id?: string
          notes?: string | null
          paid_amount?: number
          remaining_amount?: number
          source?: string
          status?: string
          total_amount?: number
          updated_at?: string
        }
        Relationships: []
      }
      due_payments: {
        Row: {
          amount: number
          created_at: string
          due_id: string
          id: string
          notes: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount?: number
          created_at?: string
          due_id: string
          id?: string
          notes?: string | null
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          due_id?: string
          id?: string
          notes?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "due_payments_due_id_fkey"
            columns: ["due_id"]
            isOneToOne: false
            referencedRelation: "dues"
            referencedColumns: ["id"]
          },
        ]
      }
      due_people: {
        Row: {
          created_at: string
          due_id: string
          email: string
          id: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          due_id: string
          email: string
          id?: string
          role?: string
          user_id: string
        }
        Update: {
          created_at?: string
          due_id?: string
          email?: string
          id?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "due_people_due_id_fkey"
            columns: ["due_id"]
            isOneToOne: false
            referencedRelation: "dues"
            referencedColumns: ["id"]
          },
        ]
      }
      dues: {
        Row: {
          created_at: string
          due_date: string | null
          emi_details: Json | null
          frequency: string
          id: string
          notes: string | null
          title: string
          total_amount: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          due_date?: string | null
          emi_details?: Json | null
          frequency?: string
          id?: string
          notes?: string | null
          title: string
          total_amount?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          due_date?: string | null
          emi_details?: Json | null
          frequency?: string
          id?: string
          notes?: string | null
          title?: string
          total_amount?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      expense_books: {
        Row: {
          archived: boolean
          color: string
          created_at: string
          created_by: string
          currency: string
          description: string | null
          icon: string
          id: string
          include_in_reports: boolean | null
          name: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          archived?: boolean
          color?: string
          created_at?: string
          created_by: string
          currency?: string
          description?: string | null
          icon?: string
          id?: string
          include_in_reports?: boolean | null
          name: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          archived?: boolean
          color?: string
          created_at?: string
          created_by?: string
          currency?: string
          description?: string | null
          icon?: string
          id?: string
          include_in_reports?: boolean | null
          name?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      expenses: {
        Row: {
          amount: number
          book_id: string
          category_id: string | null
          created_at: string
          created_by: string
          date: string
          expense_type: string
          id: string
          notes: string | null
          paid_by: string
          payment_method: string | null
          source_id: string | null
          source_occurrence_date: string | null
          source_type: string | null
          tags: string[] | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          book_id: string
          category_id?: string | null
          created_at?: string
          created_by: string
          date?: string
          expense_type?: string
          id?: string
          notes?: string | null
          paid_by: string
          payment_method?: string | null
          source_id?: string | null
          source_occurrence_date?: string | null
          source_type?: string | null
          tags?: string[] | null
          title: string
          updated_at?: string
        }
        Update: {
          amount?: number
          book_id?: string
          category_id?: string | null
          created_at?: string
          created_by?: string
          date?: string
          expense_type?: string
          id?: string
          notes?: string | null
          paid_by?: string
          payment_method?: string | null
          source_id?: string | null
          source_occurrence_date?: string | null
          source_type?: string | null
          tags?: string[] | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "expenses_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "expense_books"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expenses_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      money_tracker_items: {
        Row: {
          account: string | null
          active: boolean
          amount: number
          automation_preference: string
          category_id: string | null
          created_at: string
          end_date: string | null
          frequency: string
          id: string
          item_type: string
          last_processed_date: string | null
          metadata: NonNullable<Json>
          name: string
          notes: string | null
          schedule_day: number | null
          start_date: string | null
          target_book_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          account?: string | null
          active?: boolean
          amount?: number
          automation_preference?: string
          category_id?: string | null
          created_at?: string
          end_date?: string | null
          frequency?: string
          id?: string
          item_type: string
          last_processed_date?: string | null
          metadata?: NonNullable<Json>
          name: string
          notes?: string | null
          schedule_day?: number | null
          start_date?: string | null
          target_book_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          account?: string | null
          active?: boolean
          amount?: number
          automation_preference?: string
          category_id?: string | null
          created_at?: string
          end_date?: string | null
          frequency?: string
          id?: string
          item_type?: string
          last_processed_date?: string | null
          metadata?: NonNullable<Json>
          name?: string
          notes?: string | null
          schedule_day?: number | null
          start_date?: string | null
          target_book_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "money_tracker_items_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "money_tracker_items_target_book_id_fkey"
            columns: ["target_book_id"]
            isOneToOne: false
            referencedRelation: "expense_books"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          created_at: string
          display_name: string | null
          email: string | null
          id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          email?: string | null
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          email?: string | null
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      recurring_expense_checklist_completions: {
        Row: {
          completed_at: string
          item_id: string
          month_start: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string
          item_id: string
          month_start: string
        }
        Update: {
          completed_at?: string
          item_id?: string
          month_start?: string
        }
        Relationships: [
          {
            foreignKeyName: "recurring_expense_checklist_completions_item_id_fkey"
            columns: ["item_id"]
            isOneToOne: false
            referencedRelation: "recurring_expense_checklist_items"
            referencedColumns: ["id"]
          },
        ]
      }
      recurring_expense_checklist_items: {
        Row: {
          amount: number | null
          created_at: string
          id: string
          notes: string | null
          sort_order: number
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount?: number | null
          created_at?: string
          id?: string
          notes?: string | null
          sort_order?: number
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number | null
          created_at?: string
          id?: string
          notes?: string | null
          sort_order?: number
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      recurring_expense_checklist_month_entries: {
        Row: {
          amount: number | null
          completed_at: string | null
          created_at: string
          deleted_at: string | null
          id: string
          month_start: string
          notes: string | null
          series_id: string | null
          sort_order: number
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount?: number | null
          completed_at?: string | null
          created_at?: string
          deleted_at?: string | null
          id?: string
          month_start: string
          notes?: string | null
          series_id?: string | null
          sort_order?: number
          title: string
          user_id: string
        }
        Update: {
          amount?: number | null
          completed_at?: string | null
          created_at?: string
          deleted_at?: string | null
          id?: string
          month_start?: string
          notes?: string | null
          series_id?: string | null
          sort_order?: number
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "recurring_expense_checklist_month_entries_series_id_fkey"
            columns: ["series_id"]
            isOneToOne: false
            referencedRelation: "recurring_expense_checklist_series"
            referencedColumns: ["id"]
          },
        ]
      }
      recurring_expense_checklist_series: {
        Row: {
          amount: number | null
          created_at: string
          id: string
          notes: string | null
          sort_order: number
          start_month: string
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount?: number | null
          created_at?: string
          id?: string
          notes?: string | null
          sort_order?: number
          start_month: string
          title: string
          user_id: string
        }
        Update: {
          amount?: number | null
          created_at?: string
          id?: string
          notes?: string | null
          sort_order?: number
          start_month?: string
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      split_bills: {
        Row: {
          created_at: string
          created_by: string
          currency: string
          id: string
          notes: string | null
          split_type: string
          title: string
          total_amount: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          currency?: string
          id?: string
          notes?: string | null
          split_type?: string
          title: string
          total_amount?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          currency?: string
          id?: string
          notes?: string | null
          split_type?: string
          title?: string
          total_amount?: number
          updated_at?: string
        }
        Relationships: []
      }
      split_participants: {
        Row: {
          created_at: string
          email: string
          id: string
          is_settled: boolean
          name: string | null
          share_amount: number
          split_bill_id: string
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          is_settled?: boolean
          name?: string | null
          share_amount?: number
          split_bill_id: string
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          is_settled?: boolean
          name?: string | null
          share_amount?: number
          split_bill_id?: string
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "split_participants_split_bill_id_fkey"
            columns: ["split_bill_id"]
            isOneToOne: false
            referencedRelation: "split_bills"
            referencedColumns: ["id"]
          },
        ]
      }
      split_payments: {
        Row: {
          amount: number
          created_at: string
          id: string
          note: string | null
          split_bill_id: string
          split_participant_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          id?: string
          note?: string | null
          split_bill_id: string
          split_participant_id: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          note?: string | null
          split_bill_id?: string
          split_participant_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "split_payments_split_bill_id_fkey"
            columns: ["split_bill_id"]
            isOneToOne: false
            referencedRelation: "split_bills"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "split_payments_split_participant_id_fkey"
            columns: ["split_participant_id"]
            isOneToOne: false
            referencedRelation: "split_participants"
            referencedColumns: ["id"]
          },
        ]
      }
      user_book_orders: {
        Row: {
          book_id: string
          created_at: string
          id: string
          sort_order: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          book_id: string
          created_at?: string
          id?: string
          sort_order?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          book_id?: string
          created_at?: string
          id?: string
          sort_order?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_book_orders_book_id_fkey"
            columns: ["book_id"]
            isOneToOne: false
            referencedRelation: "expense_books"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      act_on_debt: {
        Args: { _action_name: string; _debt_id: string }
        Returns: undefined
      }
      create_debt: { Args: { _payload: Json }; Returns: string }
      delete_debt: { Args: { _debt_id: string }; Returns: undefined }
      get_my_debts: { Args: Record<PropertyKey, never>; Returns: Json }
      is_debt_participant: {
        Args: {
          _target: Omit<
            Database["public"]["Tables"]["debts"]["Row"],
            Database["public"]["Tables"]["debts"]["ComputedFields"]
          >
        }
        Returns: boolean
      }
      record_debt_payment: {
        Args: {
          _debt_id: string
          _method: string
          _payment_amount: number
          _payment_notes?: string
          _reference?: string
          _target_installment?: string
        }
        Returns: string
      }
      update_debt: {
        Args: { _debt_id: string; _payload: Json }
        Returns: undefined
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
