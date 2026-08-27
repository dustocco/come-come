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
    PostgrestVersion: "14.17"
  }
  public: {
    Tables: {
      body_measurements: {
        Row: {
          arm_cm: number | null
          bmi: number | null
          calf_cm: number | null
          chest_cm: number | null
          created_at: string
          created_by: string
          deleted_at: string | null
          forearm_cm: number | null
          height_cm: number
          hip_cm: number | null
          id: string
          measured_on: string
          note: string | null
          shoulder_cm: number | null
          thigh_cm: number | null
          updated_at: string
          user_id: string
          waist_cm: number | null
          weight_kg: number
        }
        Insert: {
          arm_cm?: number | null
          bmi?: number | null
          calf_cm?: number | null
          chest_cm?: number | null
          created_at?: string
          created_by: string
          deleted_at?: string | null
          forearm_cm?: number | null
          height_cm: number
          hip_cm?: number | null
          id?: string
          measured_on: string
          note?: string | null
          shoulder_cm?: number | null
          thigh_cm?: number | null
          updated_at?: string
          user_id: string
          waist_cm?: number | null
          weight_kg: number
        }
        Update: {
          arm_cm?: number | null
          bmi?: number | null
          calf_cm?: number | null
          chest_cm?: number | null
          created_at?: string
          created_by?: string
          deleted_at?: string | null
          forearm_cm?: number | null
          height_cm?: number
          hip_cm?: number | null
          id?: string
          measured_on?: string
          note?: string | null
          shoulder_cm?: number | null
          thigh_cm?: number | null
          updated_at?: string
          user_id?: string
          waist_cm?: number | null
          weight_kg?: number
        }
        Relationships: [
          {
            foreignKeyName: "body_measurements_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      food_portions: {
        Row: {
          created_at: string
          created_by: string | null
          deleted_at: string | null
          food_id: string
          grams: number
          household_id: string | null
          id: string
          is_default: boolean
          label: string
          sort_order: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          food_id: string
          grams: number
          household_id?: string | null
          id?: string
          is_default?: boolean
          label: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          food_id?: string
          grams?: number
          household_id?: string | null
          id?: string
          is_default?: boolean
          label?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "food_portions_food_id_fkey"
            columns: ["food_id"]
            isOneToOne: false
            referencedRelation: "foods"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "food_portions_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      foods: {
        Row: {
          base_quantity: number
          base_unit: string
          brand: string | null
          calcium_mg: number | null
          carb_g: number | null
          category: string | null
          cholesterol_mg: number | null
          copper_mg: number | null
          created_at: string
          created_by: string | null
          deleted_at: string | null
          density_g_per_ml: number | null
          fat_g: number | null
          fiber_g: number | null
          household_id: string | null
          id: string
          iron_mg: number | null
          kcal: number | null
          magnesium_mg: number | null
          manganese_mg: number | null
          name: string
          niacin_mg: number | null
          phosphorus_mg: number | null
          potassium_mg: number | null
          protein_g: number | null
          retinol_mcg: number | null
          riboflavin_mg: number | null
          sodium_mg: number | null
          source: string
          taco_id: number | null
          thiamine_mg: number | null
          updated_at: string
          vitamin_a_rae_mcg: number | null
          vitamin_b6_mg: number | null
          vitamin_c_mg: number | null
          zinc_mg: number | null
        }
        Insert: {
          base_quantity?: number
          base_unit?: string
          brand?: string | null
          calcium_mg?: number | null
          carb_g?: number | null
          category?: string | null
          cholesterol_mg?: number | null
          copper_mg?: number | null
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          density_g_per_ml?: number | null
          fat_g?: number | null
          fiber_g?: number | null
          household_id?: string | null
          id?: string
          iron_mg?: number | null
          kcal?: number | null
          magnesium_mg?: number | null
          manganese_mg?: number | null
          name: string
          niacin_mg?: number | null
          phosphorus_mg?: number | null
          potassium_mg?: number | null
          protein_g?: number | null
          retinol_mcg?: number | null
          riboflavin_mg?: number | null
          sodium_mg?: number | null
          source: string
          taco_id?: number | null
          thiamine_mg?: number | null
          updated_at?: string
          vitamin_a_rae_mcg?: number | null
          vitamin_b6_mg?: number | null
          vitamin_c_mg?: number | null
          zinc_mg?: number | null
        }
        Update: {
          base_quantity?: number
          base_unit?: string
          brand?: string | null
          calcium_mg?: number | null
          carb_g?: number | null
          category?: string | null
          cholesterol_mg?: number | null
          copper_mg?: number | null
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          density_g_per_ml?: number | null
          fat_g?: number | null
          fiber_g?: number | null
          household_id?: string | null
          id?: string
          iron_mg?: number | null
          kcal?: number | null
          magnesium_mg?: number | null
          manganese_mg?: number | null
          name?: string
          niacin_mg?: number | null
          phosphorus_mg?: number | null
          potassium_mg?: number | null
          protein_g?: number | null
          retinol_mcg?: number | null
          riboflavin_mg?: number | null
          sodium_mg?: number | null
          source?: string
          taco_id?: number | null
          thiamine_mg?: number | null
          updated_at?: string
          vitamin_a_rae_mcg?: number | null
          vitamin_b6_mg?: number | null
          vitamin_c_mg?: number | null
          zinc_mg?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "foods_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      household_members: {
        Row: {
          created_at: string
          created_by: string | null
          household_id: string
          id: string
          joined_at: string
          role: string
          shares_data: boolean
          status: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          household_id: string
          id?: string
          joined_at?: string
          role?: string
          shares_data?: boolean
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          household_id?: string
          id?: string
          joined_at?: string
          role?: string
          shares_data?: boolean
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "household_members_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      households: {
        Row: {
          created_at: string
          created_by: string | null
          deleted_at: string | null
          id: string
          name: string
          timezone: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          id?: string
          name: string
          timezone?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          id?: string
          name?: string
          timezone?: string
          updated_at?: string
        }
        Relationships: []
      }
      meal_log_items: {
        Row: {
          carb_g: number
          created_at: string
          created_by: string
          fat_g: number
          fiber_g: number
          food_id: string | null
          food_portion_id: string | null
          free_text: string | null
          id: string
          input_unit: string
          input_value: number
          kcal: number
          meal_log_id: string
          protein_g: number
          quantity_g: number
          sort_order: number
          user_id: string
        }
        Insert: {
          carb_g?: number
          created_at?: string
          created_by: string
          fat_g?: number
          fiber_g?: number
          food_id?: string | null
          food_portion_id?: string | null
          free_text?: string | null
          id?: string
          input_unit: string
          input_value: number
          kcal?: number
          meal_log_id: string
          protein_g?: number
          quantity_g: number
          sort_order?: number
          user_id: string
        }
        Update: {
          carb_g?: number
          created_at?: string
          created_by?: string
          fat_g?: number
          fiber_g?: number
          food_id?: string | null
          food_portion_id?: string | null
          free_text?: string | null
          id?: string
          input_unit?: string
          input_value?: number
          kcal?: number
          meal_log_id?: string
          protein_g?: number
          quantity_g?: number
          sort_order?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "meal_log_items_food_id_fkey"
            columns: ["food_id"]
            isOneToOne: false
            referencedRelation: "foods"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meal_log_items_food_portion_id_fkey"
            columns: ["food_portion_id"]
            isOneToOne: false
            referencedRelation: "food_portions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meal_log_items_meal_log_id_user_id_fkey"
            columns: ["meal_log_id", "user_id"]
            isOneToOne: false
            referencedRelation: "meal_logs"
            referencedColumns: ["id", "user_id"]
          },
        ]
      }
      meal_logs: {
        Row: {
          carb_g: number
          created_at: string
          created_by: string
          deleted_at: string | null
          fat_g: number
          fiber_g: number
          household_id: string
          id: string
          kcal: number
          logged_at: string
          logged_date: string
          meal_template_id: string | null
          micros: Json
          micros_coverage: Json
          note: string | null
          origin: string
          protein_g: number
          scheduled_meal_id: string | null
          slot_order: number | null
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          carb_g?: number
          created_at?: string
          created_by: string
          deleted_at?: string | null
          fat_g?: number
          fiber_g?: number
          household_id: string
          id?: string
          kcal?: number
          logged_at?: string
          logged_date: string
          meal_template_id?: string | null
          micros?: Json
          micros_coverage?: Json
          note?: string | null
          origin: string
          protein_g?: number
          scheduled_meal_id?: string | null
          slot_order?: number | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          carb_g?: number
          created_at?: string
          created_by?: string
          deleted_at?: string | null
          fat_g?: number
          fiber_g?: number
          household_id?: string
          id?: string
          kcal?: number
          logged_at?: string
          logged_date?: string
          meal_template_id?: string | null
          micros?: Json
          micros_coverage?: Json
          note?: string | null
          origin?: string
          protein_g?: number
          scheduled_meal_id?: string | null
          slot_order?: number | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "meal_logs_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meal_logs_meal_template_id_fkey"
            columns: ["meal_template_id"]
            isOneToOne: false
            referencedRelation: "meal_templates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meal_logs_meal_template_id_fkey"
            columns: ["meal_template_id"]
            isOneToOne: false
            referencedRelation: "v_meal_template_nutrition"
            referencedColumns: ["meal_template_id"]
          },
          {
            foreignKeyName: "meal_logs_scheduled_meal_id_user_id_fkey"
            columns: ["scheduled_meal_id", "user_id"]
            isOneToOne: false
            referencedRelation: "scheduled_meals"
            referencedColumns: ["id", "user_id"]
          },
          {
            foreignKeyName: "meal_logs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      meal_template_items: {
        Row: {
          created_at: string
          created_by: string | null
          food_id: string
          food_portion_id: string | null
          household_id: string
          id: string
          input_unit: string
          input_value: number
          is_optional: boolean
          meal_template_id: string
          note: string | null
          quantity_g: number
          sort_order: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          food_id: string
          food_portion_id?: string | null
          household_id: string
          id?: string
          input_unit: string
          input_value: number
          is_optional?: boolean
          meal_template_id: string
          note?: string | null
          quantity_g: number
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          food_id?: string
          food_portion_id?: string | null
          household_id?: string
          id?: string
          input_unit?: string
          input_value?: number
          is_optional?: boolean
          meal_template_id?: string
          note?: string | null
          quantity_g?: number
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "meal_template_items_food_id_fkey"
            columns: ["food_id"]
            isOneToOne: false
            referencedRelation: "foods"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meal_template_items_food_portion_id_fkey"
            columns: ["food_portion_id"]
            isOneToOne: false
            referencedRelation: "food_portions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meal_template_items_meal_template_id_household_id_fkey"
            columns: ["meal_template_id", "household_id"]
            isOneToOne: false
            referencedRelation: "meal_templates"
            referencedColumns: ["id", "household_id"]
          },
          {
            foreignKeyName: "meal_template_items_meal_template_id_household_id_fkey"
            columns: ["meal_template_id", "household_id"]
            isOneToOne: false
            referencedRelation: "v_meal_template_nutrition"
            referencedColumns: ["meal_template_id", "household_id"]
          },
        ]
      }
      meal_templates: {
        Row: {
          created_at: string
          created_by: string | null
          deleted_at: string | null
          household_id: string
          id: string
          is_liquid: boolean
          kind: string
          name: string
          note: string | null
          owner_user_id: string | null
          slot_order: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          household_id: string
          id?: string
          is_liquid?: boolean
          kind?: string
          name: string
          note?: string | null
          owner_user_id?: string | null
          slot_order: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          household_id?: string
          id?: string
          is_liquid?: boolean
          kind?: string
          name?: string
          note?: string | null
          owner_user_id?: string | null
          slot_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "meal_templates_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meal_templates_owner_user_id_fkey"
            columns: ["owner_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      nutrient_reference_values: {
        Row: {
          age_max: number
          age_min: number
          id: string
          nutrient_key: string
          rda: number | null
          reference: string
          sex: string
          unit: string
          upper_limit: number | null
        }
        Insert: {
          age_max: number
          age_min: number
          id?: string
          nutrient_key: string
          rda?: number | null
          reference: string
          sex: string
          unit: string
          upper_limit?: number | null
        }
        Update: {
          age_max?: number
          age_min?: number
          id?: string
          nutrient_key?: string
          rda?: number | null
          reference?: string
          sex?: string
          unit?: string
          upper_limit?: number | null
        }
        Relationships: []
      }
      nutrition_targets: {
        Row: {
          activity_factor: number
          basis_age_years: number
          basis_height_cm: number
          basis_weight_kg: number
          bmr_kcal: number
          calorie_delta_kcal: number
          carb_g: number
          created_at: string
          created_by: string
          deleted_at: string | null
          effective_from: string
          fat_g: number
          fiber_g: number
          formula: string
          id: string
          kcal: number
          note: string | null
          protein_g: number
          protein_per_kg: number | null
          source: string
          tdee_kcal: number
          updated_at: string
          user_id: string
        }
        Insert: {
          activity_factor: number
          basis_age_years: number
          basis_height_cm: number
          basis_weight_kg: number
          bmr_kcal: number
          calorie_delta_kcal?: number
          carb_g: number
          created_at?: string
          created_by: string
          deleted_at?: string | null
          effective_from: string
          fat_g: number
          fiber_g: number
          formula?: string
          id?: string
          kcal: number
          note?: string | null
          protein_g: number
          protein_per_kg?: number | null
          source?: string
          tdee_kcal: number
          updated_at?: string
          user_id: string
        }
        Update: {
          activity_factor?: number
          basis_age_years?: number
          basis_height_cm?: number
          basis_weight_kg?: number
          bmr_kcal?: number
          calorie_delta_kcal?: number
          carb_g?: number
          created_at?: string
          created_by?: string
          deleted_at?: string | null
          effective_from?: string
          fat_g?: number
          fiber_g?: number
          formula?: string
          id?: string
          kcal?: number
          note?: string | null
          protein_g?: number
          protein_per_kg?: number | null
          source?: string
          tdee_kcal?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "nutrition_targets_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      pantry_items: {
        Row: {
          brand: string | null
          created_at: string
          created_by: string | null
          days_in_use: number | null
          days_to_open: number | null
          days_total: number | null
          deleted_at: string | null
          discarded_on: string | null
          finished_on: string | null
          food_id: string | null
          household_id: string
          id: string
          name: string
          note: string | null
          opened_on: string | null
          price_cents: number | null
          purchased_on: string | null
          quantity: number | null
          status: string | null
          unit: string
          updated_at: string
        }
        Insert: {
          brand?: string | null
          created_at?: string
          created_by?: string | null
          days_in_use?: number | null
          days_to_open?: number | null
          days_total?: number | null
          deleted_at?: string | null
          discarded_on?: string | null
          finished_on?: string | null
          food_id?: string | null
          household_id: string
          id?: string
          name: string
          note?: string | null
          opened_on?: string | null
          price_cents?: number | null
          purchased_on?: string | null
          quantity?: number | null
          status?: string | null
          unit?: string
          updated_at?: string
        }
        Update: {
          brand?: string | null
          created_at?: string
          created_by?: string | null
          days_in_use?: number | null
          days_to_open?: number | null
          days_total?: number | null
          deleted_at?: string | null
          discarded_on?: string | null
          finished_on?: string | null
          food_id?: string | null
          household_id?: string
          id?: string
          name?: string
          note?: string | null
          opened_on?: string | null
          price_cents?: number | null
          purchased_on?: string | null
          quantity?: number | null
          status?: string | null
          unit?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "pantry_items_food_id_fkey"
            columns: ["food_id"]
            isOneToOne: false
            referencedRelation: "foods"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pantry_items_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          activity_level: string
          birth_date: string | null
          created_at: string
          created_by: string
          display_name: string
          goal: string
          height_cm: number | null
          home_metrics: string[]
          id: string
          sex: string | null
          target_weight_kg: number | null
          updated_at: string
        }
        Insert: {
          activity_level?: string
          birth_date?: string | null
          created_at?: string
          created_by: string
          display_name: string
          goal?: string
          height_cm?: number | null
          home_metrics?: string[]
          id: string
          sex?: string | null
          target_weight_kg?: number | null
          updated_at?: string
        }
        Update: {
          activity_level?: string
          birth_date?: string | null
          created_at?: string
          created_by?: string
          display_name?: string
          goal?: string
          height_cm?: number | null
          home_metrics?: string[]
          id?: string
          sex?: string | null
          target_weight_kg?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      scheduled_meals: {
        Row: {
          created_at: string
          created_by: string
          deleted_at: string | null
          household_id: string
          id: string
          meal_template_id: string | null
          scheduled_date: string
          slot_order: number
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          created_by: string
          deleted_at?: string | null
          household_id: string
          id?: string
          meal_template_id?: string | null
          scheduled_date: string
          slot_order: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          created_by?: string
          deleted_at?: string | null
          household_id?: string
          id?: string
          meal_template_id?: string | null
          scheduled_date?: string
          slot_order?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "scheduled_meals_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "scheduled_meals_meal_template_id_fkey"
            columns: ["meal_template_id"]
            isOneToOne: false
            referencedRelation: "meal_templates"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "scheduled_meals_meal_template_id_fkey"
            columns: ["meal_template_id"]
            isOneToOne: false
            referencedRelation: "v_meal_template_nutrition"
            referencedColumns: ["meal_template_id"]
          },
          {
            foreignKeyName: "scheduled_meals_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      v_daily_nutrition: {
        Row: {
          carb_g: number | null
          extra_count: number | null
          fat_g: number | null
          fiber_g: number | null
          household_id: string | null
          kcal: number | null
          logged_date: string | null
          meal_count: number | null
          protein_g: number | null
          user_id: string | null
        }
        Relationships: [
          {
            foreignKeyName: "meal_logs_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meal_logs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      v_daily_planned: {
        Row: {
          carb_g: number | null
          fat_g: number | null
          fiber_g: number | null
          household_id: string | null
          kcal: number | null
          meal_count: number | null
          protein_g: number | null
          scheduled_date: string | null
          user_id: string | null
        }
        Relationships: [
          {
            foreignKeyName: "scheduled_meals_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "scheduled_meals_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      v_meal_template_nutrition: {
        Row: {
          carb_g: number | null
          carb_g_required: number | null
          fat_g: number | null
          fat_g_required: number | null
          fiber_g: number | null
          fiber_g_required: number | null
          household_id: string | null
          item_count: number | null
          kcal: number | null
          kcal_required: number | null
          kind: string | null
          meal_template_id: string | null
          name: string | null
          protein_g: number | null
          protein_g_required: number | null
          slot_order: number | null
        }
        Relationships: [
          {
            foreignKeyName: "meal_templates_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      v_pantry_duration_history: {
        Row: {
          avg_days_in_use: number | null
          avg_quantity: number | null
          cycles: number | null
          food_id: string | null
          household_id: string | null
          last_finished_on: string | null
          max_days_in_use: number | null
          min_days_in_use: number | null
          name: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pantry_items_food_id_fkey"
            columns: ["food_id"]
            isOneToOne: false
            referencedRelation: "foods"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pantry_items_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
      v_pantry_reconciliation: {
        Row: {
          days_in_use: number | null
          finished_on: string | null
          food_id: string | null
          household_id: string | null
          logged_g: number | null
          logged_pct: number | null
          name: string | null
          opened_on: string | null
          pantry_item_id: string | null
          purchased_on: string | null
          quantity: number | null
          status: string | null
          unit: string | null
        }
        Relationships: [
          {
            foreignKeyName: "pantry_items_food_id_fkey"
            columns: ["food_id"]
            isOneToOne: false
            referencedRelation: "foods"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pantry_items_household_id_fkey"
            columns: ["household_id"]
            isOneToOne: false
            referencedRelation: "households"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      immutable_unaccent: { Args: { "": string }; Returns: string }
      show_limit: { Args: never; Returns: number }
      show_trgm: { Args: { "": string }; Returns: string[] }
      unaccent: { Args: { "": string }; Returns: string }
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
