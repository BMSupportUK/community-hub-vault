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
      about_us_content: {
        Row: {
          body: string
          created_at: string
          heading: string
          id: string
          section_key: string
          sort_order: number
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          heading: string
          id?: string
          section_key: string
          sort_order?: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          body?: string
          created_at?: string
          heading?: string
          id?: string
          section_key?: string
          sort_order?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      ad_events: {
        Row: {
          ad_slot_id: string
          created_at: string
          id: number
          kind: string
          page_path: string
          slot_key: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          ad_slot_id: string
          created_at?: string
          id?: number
          kind: string
          page_path?: string
          slot_key: string
          user_id?: string | null
        }
        Update: {
          ad_slot_id?: string
          created_at?: string
          id?: number
          kind?: string
          page_path?: string
          slot_key?: string
          user_id?: string | null
        }
        Relationships: []
      }
      admin_backup_codes: {
        Row: {
          batch_id: string
          code: string | null
          code_hash: string
          created_at: string
          id: string
          used_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          batch_id: string
          code?: string | null
          code_hash: string
          created_at?: string
          id?: string
          used_at?: string | null
          user_id: string
        }
        Update: {
          batch_id?: string
          code?: string | null
          code_hash?: string
          created_at?: string
          id?: string
          used_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      admin_customer_account_switches: {
        Row: {
          admin_id: string
          customer_id: string
          expires_at: string
          id: string
          return_token_hash: string
          returned_at: string | null
          started_at: string
        }
        ComputedFields: never
        Insert: {
          admin_id: string
          customer_id: string
          expires_at?: string
          id?: string
          return_token_hash: string
          returned_at?: string | null
          started_at?: string
        }
        Update: {
          admin_id?: string
          customer_id?: string
          expires_at?: string
          id?: string
          return_token_hash?: string
          returned_at?: string | null
          started_at?: string
        }
        Relationships: []
      }
      admin_enabler_issues: {
        Row: {
          created_at: string
          device: string
          display_encrypted: string | null
          expires_at: string
          id: string
          issued_by: string
          name: string
          purpose: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          device: string
          display_encrypted?: string | null
          expires_at: string
          id?: string
          issued_by: string
          name: string
          purpose: string
        }
        Update: {
          created_at?: string
          device?: string
          display_encrypted?: string | null
          expires_at?: string
          id?: string
          issued_by?: string
          name?: string
          purpose?: string
        }
        Relationships: []
      }
      admin_gate_unlocks: {
        Row: {
          gate: string
          unlocked_until: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          gate: string
          unlocked_until: string
          user_id: string
        }
        Update: {
          gate?: string
          unlocked_until?: string
          user_id?: string
        }
        Relationships: []
      }
      admin_unlock_lockouts: {
        Row: {
          failed_count: number
          last_failed_at: string | null
          locked_until: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          failed_count?: number
          last_failed_at?: string | null
          locked_until?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          failed_count?: number
          last_failed_at?: string | null
          locked_until?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      affiliate_banners: {
        Row: {
          alt_text: string | null
          created_at: string
          created_by: string | null
          id: string
          image_url: string
          link_url: string | null
          name: string
          site: string
          size: string
          updated_at: string
          zones: string[]
        }
        ComputedFields: never
        Insert: {
          alt_text?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          image_url: string
          link_url?: string | null
          name: string
          site?: string
          size?: string
          updated_at?: string
          zones?: string[]
        }
        Update: {
          alt_text?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          image_url?: string
          link_url?: string | null
          name?: string
          site?: string
          size?: string
          updated_at?: string
          zones?: string[]
        }
        Relationships: []
      }
      app_builds: {
        Row: {
          announce_updates: boolean
          app_name: string | null
          category: string
          created_at: string
          created_by: string | null
          file_name: string
          file_path: string
          file_size: number | null
          id: string
          install_instructions: string | null
          install_on_tv: boolean
          is_available: boolean
          is_current: boolean
          package_name: string | null
          release_notes: string | null
          sort_order: number
          updated_at: string
          version_name: string | null
          video_path: string | null
        }
        ComputedFields: never
        Insert: {
          announce_updates?: boolean
          app_name?: string | null
          category?: string
          created_at?: string
          created_by?: string | null
          file_name: string
          file_path: string
          file_size?: number | null
          id?: string
          install_instructions?: string | null
          install_on_tv?: boolean
          is_available?: boolean
          is_current?: boolean
          package_name?: string | null
          release_notes?: string | null
          sort_order?: number
          updated_at?: string
          version_name?: string | null
          video_path?: string | null
        }
        Update: {
          announce_updates?: boolean
          app_name?: string | null
          category?: string
          created_at?: string
          created_by?: string | null
          file_name?: string
          file_path?: string
          file_size?: number | null
          id?: string
          install_instructions?: string | null
          install_on_tv?: boolean
          is_available?: boolean
          is_current?: boolean
          package_name?: string | null
          release_notes?: string | null
          sort_order?: number
          updated_at?: string
          version_name?: string | null
          video_path?: string | null
        }
        Relationships: []
      }
      app_demos: {
        Row: {
          app_name: string | null
          category: string
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          is_active: boolean
          poster_path: string | null
          sort_order: number
          title: string
          updated_at: string
          video_path: string
        }
        ComputedFields: never
        Insert: {
          app_name?: string | null
          category?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean
          poster_path?: string | null
          sort_order?: number
          title: string
          updated_at?: string
          video_path: string
        }
        Update: {
          app_name?: string | null
          category?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean
          poster_path?: string | null
          sort_order?: number
          title?: string
          updated_at?: string
          video_path?: string
        }
        Relationships: []
      }
      app_download_log: {
        Row: {
          app_name: string | null
          build_id: string | null
          bytes: number | null
          created_at: string
          device: string | null
          enabler_reference: string | null
          id: string
          ip: string | null
          order_id: string | null
          source: string
          ticket_id: string | null
          tv_address: string | null
          user_agent: string | null
          user_id: string | null
          version_name: string | null
        }
        ComputedFields: never
        Insert: {
          app_name?: string | null
          build_id?: string | null
          bytes?: number | null
          created_at?: string
          device?: string | null
          enabler_reference?: string | null
          id?: string
          ip?: string | null
          order_id?: string | null
          source: string
          ticket_id?: string | null
          tv_address?: string | null
          user_agent?: string | null
          user_id?: string | null
          version_name?: string | null
        }
        Update: {
          app_name?: string | null
          build_id?: string | null
          bytes?: number | null
          created_at?: string
          device?: string | null
          enabler_reference?: string | null
          id?: string
          ip?: string | null
          order_id?: string | null
          source?: string
          ticket_id?: string | null
          tv_address?: string | null
          user_agent?: string | null
          user_id?: string | null
          version_name?: string | null
        }
        Relationships: []
      }
      app_installs: {
        Row: {
          app_version: string | null
          device: string
          first_seen_at: string
          id: string
          last_seen_at: string
          platform: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          app_version?: string | null
          device?: string
          first_seen_at?: string
          id?: string
          last_seen_at?: string
          platform?: string
          user_id: string
        }
        Update: {
          app_version?: string | null
          device?: string
          first_seen_at?: string
          id?: string
          last_seen_at?: string
          platform?: string
          user_id?: string
        }
        Relationships: []
      }
      app_settings: {
        Row: {
          key: string
          updated_at: string
          updated_by: string | null
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          key: string
          updated_at?: string
          updated_by?: string | null
          value: NonNullable<Json>
        }
        Update: {
          key?: string
          updated_at?: string
          updated_by?: string | null
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      app_transfers: {
        Row: {
          build_id: string
          download_count: number
          expires_at: string
          id: string
          install_app_version: string | null
          install_device: string | null
          installed_at: string | null
          issued_at: string
          last_download_at: string | null
          last_download_bytes: number
          last_download_device: string | null
          last_download_ip: string | null
          last_download_started_at: string | null
          last_download_status: string | null
          last_download_total_bytes: number | null
          last_download_user_agent: string | null
          pin_attempts: number
          pin_hash: string | null
          pin_verified_at: string | null
          token: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          build_id: string
          download_count?: number
          expires_at: string
          id?: string
          install_app_version?: string | null
          install_device?: string | null
          installed_at?: string | null
          issued_at?: string
          last_download_at?: string | null
          last_download_bytes?: number
          last_download_device?: string | null
          last_download_ip?: string | null
          last_download_started_at?: string | null
          last_download_status?: string | null
          last_download_total_bytes?: number | null
          last_download_user_agent?: string | null
          pin_attempts?: number
          pin_hash?: string | null
          pin_verified_at?: string | null
          token: string
          user_id: string
        }
        Update: {
          build_id?: string
          download_count?: number
          expires_at?: string
          id?: string
          install_app_version?: string | null
          install_device?: string | null
          installed_at?: string | null
          issued_at?: string
          last_download_at?: string | null
          last_download_bytes?: number
          last_download_device?: string | null
          last_download_ip?: string | null
          last_download_started_at?: string | null
          last_download_status?: string | null
          last_download_total_bytes?: number | null
          last_download_user_agent?: string | null
          pin_attempts?: number
          pin_hash?: string | null
          pin_verified_at?: string | null
          token?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "app_transfers_build_id_fkey"
            columns: ["build_id"]
            isOneToOne: false
            referencedRelation: "app_builds"
            referencedColumns: ["id"]
          },
        ]
      }
      application_access_sessions: {
        Row: {
          expires_at: string
          granted_at: string
          last_activity_at: string
          locked: boolean
          scope: string
          session_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          expires_at: string
          granted_at?: string
          last_activity_at?: string
          locked?: boolean
          scope: string
          session_id: string
          user_id: string
        }
        Update: {
          expires_at?: string
          granted_at?: string
          last_activity_at?: string
          locked?: boolean
          scope?: string
          session_id?: string
          user_id?: string
        }
        Relationships: []
      }
      automated_messages: {
        Row: {
          body: string
          category: string
          channel: string
          description: string
          key: string
          label: string
          placeholders: string[]
          sort_order: number
          subject: string | null
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          body: string
          category?: string
          channel?: string
          description?: string
          key: string
          label: string
          placeholders?: string[]
          sort_order?: number
          subject?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          body?: string
          category?: string
          channel?: string
          description?: string
          key?: string
          label?: string
          placeholders?: string[]
          sort_order?: number
          subject?: string | null
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      away_log: {
        Row: {
          created_at: string
          ends_at: string | null
          id: string
          reason: string
          starts_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          ends_at?: string | null
          id?: string
          reason: string
          starts_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          ends_at?: string | null
          id?: string
          reason?: string
          starts_at?: string
          user_id?: string
        }
        Relationships: []
      }
      bank_transfer_details: {
        Row: {
          account_name: string
          account_number: string
          bic: string | null
          created_at: string
          iban: string | null
          id: string
          instructions: string | null
          reference_prefix: string
          singleton: boolean
          sort_code: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          account_name?: string
          account_number?: string
          bic?: string | null
          created_at?: string
          iban?: string | null
          id?: string
          instructions?: string | null
          reference_prefix?: string
          singleton?: boolean
          sort_code?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          account_name?: string
          account_number?: string
          bic?: string | null
          created_at?: string
          iban?: string | null
          id?: string
          instructions?: string | null
          reference_prefix?: string
          singleton?: boolean
          sort_code?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      bank_transfer_permissions: {
        Row: {
          created_at: string
          expires_at: string | null
          granted_by: string | null
          id: string
          note: string | null
          revoked_at: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at?: string | null
          granted_by?: string | null
          id?: string
          note?: string | null
          revoked_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string | null
          granted_by?: string | null
          id?: string
          note?: string | null
          revoked_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      blacklist_entries: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          kind: Database["public"]["Enums"]["blacklist_kind"]
          reason: string | null
          value: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          kind: Database["public"]["Enums"]["blacklist_kind"]
          reason?: string | null
          value: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          kind?: Database["public"]["Enums"]["blacklist_kind"]
          reason?: string | null
          value?: string
        }
        Relationships: []
      }
      bm_inbox_messages: {
        Row: {
          body: string
          created_at: string
          deleted_at: string | null
          edited_at: string | null
          id: string
          image_path: string | null
          sender_id: string
          thread_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          deleted_at?: string | null
          edited_at?: string | null
          id?: string
          image_path?: string | null
          sender_id: string
          thread_id: string
        }
        Update: {
          body?: string
          created_at?: string
          deleted_at?: string | null
          edited_at?: string | null
          id?: string
          image_path?: string | null
          sender_id?: string
          thread_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bm_inbox_messages_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bm_inbox_messages_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "bm_inbox_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      bm_inbox_reports: {
        Row: {
          created_at: string
          id: string
          message_id: string
          message_snapshot: string
          reason: string
          reporter_id: string
          reviewed_at: string | null
          reviewed_by: string | null
          sender_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          message_id: string
          message_snapshot: string
          reason: string
          reporter_id: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          sender_id: string
          status?: string
        }
        Update: {
          created_at?: string
          id?: string
          message_id?: string
          message_snapshot?: string
          reason?: string
          reporter_id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          sender_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "bm_inbox_reports_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "bm_inbox_messages"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bm_inbox_reports_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bm_inbox_reports_reviewed_by_fkey"
            columns: ["reviewed_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bm_inbox_reports_sender_id_fkey"
            columns: ["sender_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      bm_inbox_threads: {
        Row: {
          created_at: string
          id: string
          read_high: string
          read_low: string
          user_high: string
          user_low: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          read_high?: string
          read_low?: string
          user_high: string
          user_low: string
        }
        Update: {
          created_at?: string
          id?: string
          read_high?: string
          read_low?: string
          user_high?: string
          user_low?: string
        }
        Relationships: [
          {
            foreignKeyName: "bm_inbox_threads_user_high_fkey"
            columns: ["user_high"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bm_inbox_threads_user_low_fkey"
            columns: ["user_low"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      boro_entrants: {
        Row: {
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          user_id?: string
        }
        Relationships: []
      }
      boro_espn_summary_cache: {
        Row: {
          created_at: string
          event_id: string
          payload: NonNullable<Json>
          slug: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          event_id: string
          payload: NonNullable<Json>
          slug: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          event_id?: string
          payload?: NonNullable<Json>
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      boro_fixtures: {
        Row: {
          away_reds: number
          away_score: number | null
          away_team: string
          competition: string
          created_at: string
          date_tbc: boolean
          home_reds: number
          home_score: number | null
          home_team: string
          id: string
          kickoff_at: string
          minute: number | null
          minute_added: number | null
          month_key: string | null
          status: string
          updated_at: string
          venue: string | null
        }
        ComputedFields: never
        Insert: {
          away_reds?: number
          away_score?: number | null
          away_team: string
          competition?: string
          created_at?: string
          date_tbc?: boolean
          home_reds?: number
          home_score?: number | null
          home_team: string
          id?: string
          kickoff_at: string
          minute?: number | null
          minute_added?: number | null
          month_key?: string | null
          status?: string
          updated_at?: string
          venue?: string | null
        }
        Update: {
          away_reds?: number
          away_score?: number | null
          away_team?: string
          competition?: string
          created_at?: string
          date_tbc?: boolean
          home_reds?: number
          home_score?: number | null
          home_team?: string
          id?: string
          kickoff_at?: string
          minute?: number | null
          minute_added?: number | null
          month_key?: string | null
          status?: string
          updated_at?: string
          venue?: string | null
        }
        Relationships: []
      }
      boro_guest_entrants: {
        Row: {
          created_at: string
          display_name: string
          email: string
          id: string
          pin_hash: string
          pin_reset_expires_at: string | null
          pin_reset_hash: string | null
          pin_salt: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name: string
          email: string
          id?: string
          pin_hash: string
          pin_reset_expires_at?: string | null
          pin_reset_hash?: string | null
          pin_salt: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_name?: string
          email?: string
          id?: string
          pin_hash?: string
          pin_reset_expires_at?: string | null
          pin_reset_hash?: string | null
          pin_salt?: string
          updated_at?: string
        }
        Relationships: []
      }
      boro_match_centre: {
        Row: {
          fetched_at: string | null
          id: string
          last_result: Json | null
          last_result_manual: boolean
          league_position: Json | null
          league_position_manual: boolean
          next_fixture: Json | null
          next_fixture_manual: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          fetched_at?: string | null
          id?: string
          last_result?: Json | null
          last_result_manual?: boolean
          league_position?: Json | null
          league_position_manual?: boolean
          next_fixture?: Json | null
          next_fixture_manual?: boolean
          updated_at?: string
        }
        Update: {
          fetched_at?: string | null
          id?: string
          last_result?: Json | null
          last_result_manual?: boolean
          league_position?: Json | null
          league_position_manual?: boolean
          next_fixture?: Json | null
          next_fixture_manual?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      boro_match_event_posts: {
        Row: {
          clock: string | null
          created_at: string
          event_key: string
          fingerprint: string
          fixture_id: string
          id: string
          kind: string
          post_id: string | null
          revision: number
          summary: string
          topic_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          clock?: string | null
          created_at?: string
          event_key: string
          fingerprint: string
          fixture_id: string
          id?: string
          kind: string
          post_id?: string | null
          revision?: number
          summary: string
          topic_id?: string | null
          updated_at?: string
        }
        Update: {
          clock?: string | null
          created_at?: string
          event_key?: string
          fingerprint?: string
          fixture_id?: string
          id?: string
          kind?: string
          post_id?: string | null
          revision?: number
          summary?: string
          topic_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "boro_match_event_posts_fixture_id_fkey"
            columns: ["fixture_id"]
            isOneToOne: false
            referencedRelation: "boro_fixtures"
            referencedColumns: ["id"]
          },
        ]
      }
      boro_prediction_final_reminders: {
        Row: {
          created_at: string
          entrant_id: string
          entrant_kind: string
          fixture_id: string
          id: string
          recipient_email: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          entrant_id: string
          entrant_kind: string
          fixture_id: string
          id?: string
          recipient_email: string
        }
        Update: {
          created_at?: string
          entrant_id?: string
          entrant_kind?: string
          fixture_id?: string
          id?: string
          recipient_email?: string
        }
        Relationships: []
      }
      boro_prediction_reminders: {
        Row: {
          entrant_id: string
          entrant_kind: string
          id: string
          recipient_email: string
          sent_date: string
        }
        ComputedFields: never
        Insert: {
          entrant_id: string
          entrant_kind: string
          id?: string
          recipient_email: string
          sent_date: string
        }
        Update: {
          entrant_id?: string
          entrant_kind?: string
          id?: string
          recipient_email?: string
          sent_date?: string
        }
        Relationships: []
      }
      boro_predictions: {
        Row: {
          away_pred: number
          created_at: string
          fixture_id: string
          guest_id: string | null
          home_pred: number
          id: string
          points: number | null
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          away_pred: number
          created_at?: string
          fixture_id: string
          guest_id?: string | null
          home_pred: number
          id?: string
          points?: number | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          away_pred?: number
          created_at?: string
          fixture_id?: string
          guest_id?: string | null
          home_pred?: number
          id?: string
          points?: number | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "boro_predictions_fixture_id_fkey"
            columns: ["fixture_id"]
            isOneToOne: false
            referencedRelation: "boro_fixtures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "boro_predictions_guest_id_fkey"
            columns: ["guest_id"]
            isOneToOne: false
            referencedRelation: "boro_guest_entrants"
            referencedColumns: ["id"]
          },
        ]
      }
      boro_team_sheets: {
        Row: {
          caption: string | null
          created_at: string
          fixture_id: string | null
          id: string
          image_url: string
          is_update: boolean
          post_id: string | null
          posted_at: string
          side: string | null
          source_url: string | null
          status: string
          topic_id: string | null
          tweet_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          caption?: string | null
          created_at?: string
          fixture_id?: string | null
          id?: string
          image_url: string
          is_update?: boolean
          post_id?: string | null
          posted_at?: string
          side?: string | null
          source_url?: string | null
          status?: string
          topic_id?: string | null
          tweet_id?: string | null
          updated_at?: string
        }
        Update: {
          caption?: string | null
          created_at?: string
          fixture_id?: string | null
          id?: string
          image_url?: string
          is_update?: boolean
          post_id?: string | null
          posted_at?: string
          side?: string | null
          source_url?: string | null
          status?: string
          topic_id?: string | null
          tweet_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "boro_team_sheets_fixture_id_fkey"
            columns: ["fixture_id"]
            isOneToOne: false
            referencedRelation: "boro_fixtures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "boro_team_sheets_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "forum_posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "boro_team_sheets_topic_id_fkey"
            columns: ["topic_id"]
            isOneToOne: false
            referencedRelation: "forum_topics"
            referencedColumns: ["id"]
          },
        ]
      }
      break_plan_times: {
        Row: {
          created_at: string
          kind: string
          label: string
          shift_date: string
          start_min: number | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          kind: string
          label: string
          shift_date: string
          start_min?: number | null
          user_id: string
        }
        Update: {
          created_at?: string
          kind?: string
          label?: string
          shift_date?: string
          start_min?: number | null
          user_id?: string
        }
        Relationships: []
      }
      breaks: {
        Row: {
          ended_at: string | null
          id: string
          kind: Database["public"]["Enums"]["break_kind"]
          shift_id: string
          started_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          ended_at?: string | null
          id?: string
          kind: Database["public"]["Enums"]["break_kind"]
          shift_id: string
          started_at?: string
          user_id: string
        }
        Update: {
          ended_at?: string | null
          id?: string
          kind?: Database["public"]["Enums"]["break_kind"]
          shift_id?: string
          started_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "breaks_shift_id_fkey"
            columns: ["shift_id"]
            isOneToOne: false
            referencedRelation: "shifts"
            referencedColumns: ["id"]
          },
        ]
      }
      business_hours: {
        Row: {
          close_time: string
          day_of_week: number
          is_closed: boolean
          open_time: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          close_time?: string
          day_of_week: number
          is_closed?: boolean
          open_time?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          close_time?: string
          day_of_week?: number
          is_closed?: boolean
          open_time?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      call_diagnostics: {
        Row: {
          created_at: string
          details: NonNullable<Json>
          event: string
          id: string
          recorded_by: string
          side: string
          topic: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          details?: NonNullable<Json>
          event: string
          id?: string
          recorded_by?: string
          side: string
          topic: string
        }
        Update: {
          created_at?: string
          details?: NonNullable<Json>
          event?: string
          id?: string
          recorded_by?: string
          side?: string
          topic?: string
        }
        Relationships: []
      }
      captcha_backup_attempts: {
        Row: {
          created_at: string
          id: string
          ip_hash: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          ip_hash: string
        }
        Update: {
          created_at?: string
          id?: string
          ip_hash?: string
        }
        Relationships: []
      }
      channel_permissions: {
        Row: {
          can_delete: boolean
          can_mention: boolean
          can_send: boolean
          can_view: boolean
          channel_id: string
          role: Database["public"]["Enums"]["app_role"]
        }
        ComputedFields: never
        Insert: {
          can_delete?: boolean
          can_mention?: boolean
          can_send?: boolean
          can_view?: boolean
          channel_id: string
          role: Database["public"]["Enums"]["app_role"]
        }
        Update: {
          can_delete?: boolean
          can_mention?: boolean
          can_send?: boolean
          can_view?: boolean
          channel_id?: string
          role?: Database["public"]["Enums"]["app_role"]
        }
        Relationships: [
          {
            foreignKeyName: "channel_permissions_channel_id_fkey"
            columns: ["channel_id"]
            isOneToOne: false
            referencedRelation: "chat_channels"
            referencedColumns: ["id"]
          },
        ]
      }
      channel_reads: {
        Row: {
          channel_id: string
          last_read_at: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          channel_id: string
          last_read_at?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          channel_id?: string
          last_read_at?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      channel_welcome_embeds: {
        Row: {
          body: string
          channel_id: string
          image_url: string | null
          title: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          body?: string
          channel_id: string
          image_url?: string | null
          title?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          body?: string
          channel_id?: string
          image_url?: string | null
          title?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "channel_welcome_embeds_channel_id_fkey"
            columns: ["channel_id"]
            isOneToOne: true
            referencedRelation: "chat_channels"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_channels: {
        Row: {
          created_at: string
          group_label: string
          icon: string
          id: string
          is_protected: boolean
          name: string
          requires_fan_zone: boolean
          slow_mode_seconds: number
          slug: string
          sort_order: number
          staff_only: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          group_label?: string
          icon?: string
          id?: string
          is_protected?: boolean
          name: string
          requires_fan_zone?: boolean
          slow_mode_seconds?: number
          slug: string
          sort_order?: number
          staff_only?: boolean
          updated_at?: string
        }
        Update: {
          created_at?: string
          group_label?: string
          icon?: string
          id?: string
          is_protected?: boolean
          name?: string
          requires_fan_zone?: boolean
          slow_mode_seconds?: number
          slug?: string
          sort_order?: number
          staff_only?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      chat_messages: {
        Row: {
          channel_id: string
          content: string
          created_at: string
          edited_at: string | null
          id: string
          pinned_at: string | null
          pinned_by: string | null
          private_to: string | null
          reply_to: string | null
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          channel_id: string
          content: string
          created_at?: string
          edited_at?: string | null
          id?: string
          pinned_at?: string | null
          pinned_by?: string | null
          private_to?: string | null
          reply_to?: string | null
          sender_id: string
        }
        Update: {
          channel_id?: string
          content?: string
          created_at?: string
          edited_at?: string | null
          id?: string
          pinned_at?: string | null
          pinned_by?: string | null
          private_to?: string | null
          reply_to?: string | null
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_messages_channel_id_fkey"
            columns: ["channel_id"]
            isOneToOne: false
            referencedRelation: "chat_channels"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "chat_messages_reply_to_fkey"
            columns: ["reply_to"]
            isOneToOne: false
            referencedRelation: "chat_messages"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_mutes: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          muted_by: string
          reason: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at: string
          id?: string
          muted_by: string
          reason?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          muted_by?: string
          reason?: string | null
          user_id?: string
        }
        Relationships: []
      }
      checkout_chat_messages: {
        Row: {
          content: string
          created_at: string
          id: string
          order_id: string
          sender: string
          staff_id: string | null
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          order_id: string
          sender: string
          staff_id?: string | null
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          order_id?: string
          sender?: string
          staff_id?: string | null
        }
        Relationships: []
      }
      contact_submissions: {
        Row: {
          created_at: string
          email: string
          id: string
          ip_address: string | null
          message: string
          name: string
          subject: string
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          ip_address?: string | null
          message: string
          name: string
          subject: string
          user_agent?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          ip_address?: string | null
          message?: string
          name?: string
          subject?: string
          user_agent?: string | null
        }
        Relationships: []
      }
      content_reports: {
        Row: {
          created_at: string
          id: string
          kind: string
          notes: string | null
          reason: string
          reporter_id: string
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          target_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kind: string
          notes?: string | null
          reason: string
          reporter_id: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          target_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          notes?: string | null
          reason?: string
          reporter_id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          target_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      cover_requests: {
        Row: {
          cover_until: string
          created_at: string
          decided_at: string | null
          decided_by: string | null
          id: string
          reason: string
          shift_id: string | null
          slot_id: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cover_until: string
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          id?: string
          reason: string
          shift_id?: string | null
          slot_id?: string | null
          status?: string
          user_id: string
        }
        Update: {
          cover_until?: string
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          id?: string
          reason?: string
          shift_id?: string | null
          slot_id?: string | null
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      credential_change_events: {
        Row: {
          changed_at: string
          credential_id: string
          id: string
          owner_id: string
        }
        ComputedFields: never
        Insert: {
          changed_at?: string
          credential_id: string
          id?: string
          owner_id: string
        }
        Update: {
          changed_at?: string
          credential_id?: string
          id?: string
          owner_id?: string
        }
        Relationships: []
      }
      customer_account_packages: {
        Row: {
          account_id: string
          allocated_at: string
          allocated_by: string
          customer_id: string
          product_id: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          allocated_at?: string
          allocated_by: string
          customer_id: string
          product_id: string
        }
        Update: {
          account_id?: string
          allocated_at?: string
          allocated_by?: string
          customer_id?: string
          product_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "customer_account_packages_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_account_renewal_dates: {
        Row: {
          account_id: string
          customer_id: string
          renewed_date: string
          updated_at: string
          updated_by: string
        }
        ComputedFields: never
        Insert: {
          account_id: string
          customer_id: string
          renewed_date: string
          updated_at?: string
          updated_by: string
        }
        Update: {
          account_id?: string
          customer_id?: string
          renewed_date?: string
          updated_at?: string
          updated_by?: string
        }
        Relationships: []
      }
      customer_list_usernames: {
        Row: {
          customer_id: string
          updated_at: string
          updated_by: string
          username: string
        }
        ComputedFields: never
        Insert: {
          customer_id: string
          updated_at?: string
          updated_by: string
          username: string
        }
        Update: {
          customer_id?: string
          updated_at?: string
          updated_by?: string
          username?: string
        }
        Relationships: []
      }
      customer_numbers: {
        Row: {
          created_at: string
          number: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          number: number
          user_id: string
        }
        Update: {
          created_at?: string
          number?: number
          user_id?: string
        }
        Relationships: []
      }
      customer_numbers_retired: {
        Row: {
          number: number
          retired_at: string
        }
        ComputedFields: never
        Insert: {
          number: number
          retired_at?: string
        }
        Update: {
          number?: number
          retired_at?: string
        }
        Relationships: []
      }
      customer_package_allocations: {
        Row: {
          allocated_at: string
          allocated_by: string
          customer_id: string
          product_id: string
        }
        ComputedFields: never
        Insert: {
          allocated_at?: string
          allocated_by: string
          customer_id: string
          product_id: string
        }
        Update: {
          allocated_at?: string
          allocated_by?: string
          customer_id?: string
          product_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "customer_package_allocations_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_portal_links: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          revoked_at: string | null
          token_hash: string
          used_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at?: string
          id?: string
          revoked_at?: string | null
          token_hash: string
          used_at?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          revoked_at?: string | null
          token_hash?: string
          used_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      customer_portal_login_codes: {
        Row: {
          code_hash: string
          expires_at: string
          failed_attempts: number
          issued_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          code_hash: string
          expires_at?: string
          failed_attempts?: number
          issued_at?: string
          user_id: string
        }
        Update: {
          code_hash?: string
          expires_at?: string
          failed_attempts?: number
          issued_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "customer_portal_login_codes_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_portals: {
        Row: {
          code: string
          code_set_at: string
          created_at: string
          previous_code: string | null
          reset_at: string | null
          unlocked_until: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          code: string
          code_set_at?: string
          created_at?: string
          previous_code?: string | null
          reset_at?: string | null
          unlocked_until?: string | null
          user_id: string
        }
        Update: {
          code?: string
          code_set_at?: string
          created_at?: string
          previous_code?: string | null
          reset_at?: string | null
          unlocked_until?: string | null
          user_id?: string
        }
        Relationships: []
      }
      customer_renewal_date_corrections: {
        Row: {
          customer_id: string
          renewed_date: string
          updated_at: string
          updated_by: string
        }
        ComputedFields: never
        Insert: {
          customer_id: string
          renewed_date: string
          updated_at?: string
          updated_by: string
        }
        Update: {
          customer_id?: string
          renewed_date?: string
          updated_at?: string
          updated_by?: string
        }
        Relationships: []
      }
      customer_reviews: {
        Row: {
          body: string
          created_at: string
          id: string
          rating: number
          reviewed_at: string | null
          reviewed_by: string | null
          status: Database["public"]["Enums"]["review_status"]
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          rating: number
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["review_status"]
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          rating?: number
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["review_status"]
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      customer_subscription_history: {
        Row: {
          customer_id: string
          first_subscription_date: string
          updated_at: string
          updated_by: string
        }
        ComputedFields: never
        Insert: {
          customer_id: string
          first_subscription_date: string
          updated_at?: string
          updated_by: string
        }
        Update: {
          customer_id?: string
          first_subscription_date?: string
          updated_at?: string
          updated_by?: string
        }
        Relationships: []
      }
      device_push_tokens: {
        Row: {
          created_at: string
          id: string
          last_seen_at: string
          platform: string
          token: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          last_seen_at?: string
          platform?: string
          token: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          last_seen_at?: string
          platform?: string
          token?: string
          user_id?: string
        }
        Relationships: []
      }
      direct_install_links: {
        Row: {
          admin_issue_id: string | null
          code_at: string | null
          code_hash: string
          completed_at: string | null
          created_at: string
          downloaded_at: string | null
          expires_at: string
          id: string
          permission_at: string | null
          signed_in_at: string | null
          used_count: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          admin_issue_id?: string | null
          code_at?: string | null
          code_hash: string
          completed_at?: string | null
          created_at?: string
          downloaded_at?: string | null
          expires_at: string
          id?: string
          permission_at?: string | null
          signed_in_at?: string | null
          used_count?: number
          user_id: string
        }
        Update: {
          admin_issue_id?: string | null
          code_at?: string | null
          code_hash?: string
          completed_at?: string | null
          created_at?: string
          downloaded_at?: string | null
          expires_at?: string
          id?: string
          permission_at?: string | null
          signed_in_at?: string | null
          used_count?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "direct_install_links_admin_issue_id_fkey"
            columns: ["admin_issue_id"]
            isOneToOne: false
            referencedRelation: "admin_enabler_issues"
            referencedColumns: ["id"]
          },
        ]
      }
      discord_import_queue: {
        Row: {
          created_at: string
          created_by: string | null
          forwarded_from: string | null
          id: string
          parsed_event: NonNullable<Json>
          raw_text: string
          resolved_at: string | null
          resolved_by: string | null
          source: string
          source_ref: string | null
          status: string
          suggested_category_id: string | null
          suggested_subcategory: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          forwarded_from?: string | null
          id?: string
          parsed_event: NonNullable<Json>
          raw_text: string
          resolved_at?: string | null
          resolved_by?: string | null
          source?: string
          source_ref?: string | null
          status?: string
          suggested_category_id?: string | null
          suggested_subcategory?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          forwarded_from?: string | null
          id?: string
          parsed_event?: NonNullable<Json>
          raw_text?: string
          resolved_at?: string | null
          resolved_by?: string | null
          source?: string
          source_ref?: string | null
          status?: string
          suggested_category_id?: string | null
          suggested_subcategory?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "discord_import_queue_suggested_category_id_fkey"
            columns: ["suggested_category_id"]
            isOneToOne: false
            referencedRelation: "sports_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      discount_code_products: {
        Row: {
          created_at: string
          discount_code_id: string
          product_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          discount_code_id: string
          product_id: string
        }
        Update: {
          created_at?: string
          discount_code_id?: string
          product_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "discount_code_products_discount_code_id_fkey"
            columns: ["discount_code_id"]
            isOneToOne: false
            referencedRelation: "discount_codes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "discount_code_products_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      discount_codes: {
        Row: {
          amount_cents: number | null
          code: string
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          is_active: boolean
          percent: number | null
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          amount_cents?: number | null
          code: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean
          percent?: number | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          amount_cents?: number | null
          code?: string
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          is_active?: boolean
          percent?: number | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: []
      }
      early_finish_requests: {
        Row: {
          created_at: string
          decided_at: string | null
          decided_by: string | null
          id: string
          reason: string | null
          shift_id: string
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          id?: string
          reason?: string | null
          shift_id: string
          status?: string
          user_id: string
        }
        Update: {
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          id?: string
          reason?: string | null
          shift_id?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "early_finish_requests_shift_id_fkey"
            columns: ["shift_id"]
            isOneToOne: false
            referencedRelation: "shifts"
            referencedColumns: ["id"]
          },
        ]
      }
      email_forwarding_confirmations: {
        Row: {
          confirmation_code: string | null
          confirmation_url: string | null
          created_at: string
          excerpt: string
          id: string
          received_at: string
          sender: string
          subject: string
        }
        ComputedFields: never
        Insert: {
          confirmation_code?: string | null
          confirmation_url?: string | null
          created_at?: string
          excerpt?: string
          id?: string
          received_at?: string
          sender: string
          subject: string
        }
        Update: {
          confirmation_code?: string | null
          confirmation_url?: string | null
          created_at?: string
          excerpt?: string
          id?: string
          received_at?: string
          sender?: string
          subject?: string
        }
        Relationships: []
      }
      email_list_members: {
        Row: {
          created_at: string
          email: string
          id: string
          list_key: string
          source: string | null
          unsubscribed_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          list_key: string
          source?: string | null
          unsubscribed_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          list_key?: string
          source?: string | null
          unsubscribed_at?: string | null
        }
        Relationships: []
      }
      email_send_log: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          message_id: string | null
          metadata: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email?: string
          status?: string
          template_name?: string
        }
        Relationships: []
      }
      email_send_state: {
        Row: {
          auth_email_ttl_minutes: number
          batch_size: number
          id: number
          retry_after_until: string | null
          send_delay_ms: number
          transactional_email_ttl_minutes: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Update: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Relationships: []
      }
      email_templates: {
        Row: {
          created_at: string
          html_body: string
          key: string
          subject: string
          text_body: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          html_body: string
          key: string
          subject: string
          text_body: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          created_at?: string
          html_body?: string
          key?: string
          subject?: string
          text_body?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      email_unsubscribe_tokens: {
        Row: {
          created_at: string
          email: string
          id: string
          token: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          token: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          token?: string
          used_at?: string | null
        }
        Relationships: []
      }
      email_verification_codes: {
        Row: {
          attempts: number
          code_hash: string
          consumed_at: string | null
          created_at: string
          expires_at: string
          id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          code_hash: string
          consumed_at?: string | null
          created_at?: string
          expires_at: string
          id?: string
          user_id: string
        }
        Update: {
          attempts?: number
          code_hash?: string
          consumed_at?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          user_id?: string
        }
        Relationships: []
      }
      enabler_confirm_codes: {
        Row: {
          app: string | null
          bound_order_id: string | null
          bound_ticket_id: string | null
          checks: NonNullable<Json>
          code_hash: string
          created_at: string
          device: string
          expires_at: string
          kind: string
          pin_id: string | null
          reference_display: string | null
          refresh_request_id: string | null
          refresh_requested_at: string | null
          refresh_state: string | null
          refresh_token_hash: string | null
          session_id: string | null
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          app?: string | null
          bound_order_id?: string | null
          bound_ticket_id?: string | null
          checks: NonNullable<Json>
          code_hash: string
          created_at?: string
          device: string
          expires_at: string
          kind?: string
          pin_id?: string | null
          reference_display?: string | null
          refresh_request_id?: string | null
          refresh_requested_at?: string | null
          refresh_state?: string | null
          refresh_token_hash?: string | null
          session_id?: string | null
          used_at?: string | null
        }
        Update: {
          app?: string | null
          bound_order_id?: string | null
          bound_ticket_id?: string | null
          checks?: NonNullable<Json>
          code_hash?: string
          created_at?: string
          device?: string
          expires_at?: string
          kind?: string
          pin_id?: string | null
          reference_display?: string | null
          refresh_request_id?: string | null
          refresh_requested_at?: string | null
          refresh_state?: string | null
          refresh_token_hash?: string | null
          session_id?: string | null
          used_at?: string | null
        }
        Relationships: []
      }
      enabler_device_tokens: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          pin_id: string
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at: string
          id?: string
          pin_id: string
          token_hash: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          pin_id?: string
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "enabler_device_tokens_pin_id_fkey"
            columns: ["pin_id"]
            isOneToOne: false
            referencedRelation: "enabler_login_pins"
            referencedColumns: ["id"]
          },
        ]
      }
      enabler_handoffs: {
        Row: {
          admin_issue_id: string | null
          app_paths: string[]
          code_hash: string
          completed_apps: string[] | null
          completed_at: string | null
          created_at: string
          device: string
          expires_at: string
          help_plan: number
          id: string
          permission_at: string | null
          purpose: string
          signed_in_at: string | null
          ticket_id: string | null
          used_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          admin_issue_id?: string | null
          app_paths?: string[]
          code_hash: string
          completed_apps?: string[] | null
          completed_at?: string | null
          created_at?: string
          device: string
          expires_at?: string
          help_plan: number
          id?: string
          permission_at?: string | null
          purpose?: string
          signed_in_at?: string | null
          ticket_id?: string | null
          used_at?: string | null
          user_id: string
        }
        Update: {
          admin_issue_id?: string | null
          app_paths?: string[]
          code_hash?: string
          completed_apps?: string[] | null
          completed_at?: string | null
          created_at?: string
          device?: string
          expires_at?: string
          help_plan?: number
          id?: string
          permission_at?: string | null
          purpose?: string
          signed_in_at?: string | null
          ticket_id?: string | null
          used_at?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "enabler_handoffs_admin_issue_id_fkey"
            columns: ["admin_issue_id"]
            isOneToOne: false
            referencedRelation: "admin_enabler_issues"
            referencedColumns: ["id"]
          },
        ]
      }
      enabler_login_pins: {
        Row: {
          admin_issue_id: string | null
          created_at: string
          expires_at: string
          id: string
          kind: string
          order_id: string | null
          pin_encrypted: string | null
          pin_hash: string
          revoked_at: string | null
          ticket_id: string | null
          user_id: string | null
          enabler_pin_owner: string | null
        }
        ComputedFields: "enabler_pin_owner"
        Insert: {
          admin_issue_id?: string | null
          created_at?: string
          expires_at: string
          id?: string
          kind?: string
          order_id?: string | null
          pin_encrypted?: string | null
          pin_hash: string
          revoked_at?: string | null
          ticket_id?: string | null
          user_id?: string | null
        }
        Update: {
          admin_issue_id?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          kind?: string
          order_id?: string | null
          pin_encrypted?: string | null
          pin_hash?: string
          revoked_at?: string | null
          ticket_id?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "enabler_login_pins_admin_issue_id_fkey"
            columns: ["admin_issue_id"]
            isOneToOne: false
            referencedRelation: "admin_enabler_issues"
            referencedColumns: ["id"]
          },
        ]
      }
      epg_channel_map: {
        Row: {
          category: string
          channel_key: string
          channel_name: string
          disabled: boolean
          epg_id: string | null
          epg_name: string | null
          feed: string | null
          manual: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          channel_key: string
          channel_name: string
          disabled?: boolean
          epg_id?: string | null
          epg_name?: string | null
          feed?: string | null
          manual?: boolean
          updated_at?: string
        }
        Update: {
          category?: string
          channel_key?: string
          channel_name?: string
          disabled?: boolean
          epg_id?: string | null
          epg_name?: string | null
          feed?: string | null
          manual?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      epg_feed_channels: {
        Row: {
          epg_id: string
          feed: string
          name: string
        }
        ComputedFields: never
        Insert: {
          epg_id: string
          feed: string
          name: string
        }
        Update: {
          epg_id?: string
          feed?: string
          name?: string
        }
        Relationships: []
      }
      epg_feeds: {
        Row: {
          channels: number
          code: string
          error: string | null
          imported_at: string | null
          matched: number
          programmes: number
          successful_at: string | null
        }
        ComputedFields: never
        Insert: {
          channels?: number
          code: string
          error?: string | null
          imported_at?: string | null
          matched?: number
          programmes?: number
          successful_at?: string | null
        }
        Update: {
          channels?: number
          code?: string
          error?: string | null
          imported_at?: string | null
          matched?: number
          programmes?: number
          successful_at?: string | null
        }
        Relationships: []
      }
      epg_import_batches: {
        Row: {
          created_at: string
          kind: string
          part: number
          payload: NonNullable<Json>
          run_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          kind: string
          part: number
          payload: NonNullable<Json>
          run_id: string
        }
        Update: {
          created_at?: string
          kind?: string
          part?: number
          payload?: NonNullable<Json>
          run_id?: string
        }
        Relationships: []
      }
      epg_programmes: {
        Row: {
          descr: string
          epg_id: string
          feed: string
          start_at: string
          stop_at: string
          title: string
        }
        ComputedFields: never
        Insert: {
          descr?: string
          epg_id: string
          feed: string
          start_at: string
          stop_at: string
          title: string
        }
        Update: {
          descr?: string
          epg_id?: string
          feed?: string
          start_at?: string
          stop_at?: string
          title?: string
        }
        Relationships: []
      }
      epg_refresh_queue: {
        Row: {
          attempts: number
          code: string
          last_error: string | null
          lease: string | null
          lease_until: string | null
          requested_at: string
          retry_at: string
          wake_hash: string | null
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          code: string
          last_error?: string | null
          lease?: string | null
          lease_until?: string | null
          requested_at?: string
          retry_at?: string
          wake_hash?: string | null
        }
        Update: {
          attempts?: number
          code?: string
          last_error?: string | null
          lease?: string | null
          lease_until?: string | null
          requested_at?: string
          retry_at?: string
          wake_hash?: string | null
        }
        Relationships: []
      }
      fan_zone_appeal_messages: {
        Row: {
          appeal_id: string
          author_id: string
          body: string
          created_at: string
          from_staff: boolean
          id: string
        }
        ComputedFields: never
        Insert: {
          appeal_id: string
          author_id: string
          body: string
          created_at?: string
          from_staff?: boolean
          id?: string
        }
        Update: {
          appeal_id?: string
          author_id?: string
          body?: string
          created_at?: string
          from_staff?: boolean
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fan_zone_appeal_messages_appeal_id_fkey"
            columns: ["appeal_id"]
            isOneToOne: false
            referencedRelation: "fan_zone_appeals"
            referencedColumns: ["id"]
          },
        ]
      }
      fan_zone_appeals: {
        Row: {
          created_at: string
          id: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      fan_zone_bans: {
        Row: {
          banned_by: string | null
          created_at: string
          expires_at: string | null
          id: string
          reason: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          banned_by?: string | null
          created_at?: string
          expires_at?: string | null
          id?: string
          reason: string
          updated_at?: string
          user_id: string
        }
        Update: {
          banned_by?: string | null
          created_at?: string
          expires_at?: string | null
          id?: string
          reason?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      fan_zone_blocks: {
        Row: {
          blocked_id: string
          blocker_id: string
          created_at: string
        }
        ComputedFields: never
        Insert: {
          blocked_id: string
          blocker_id: string
          created_at?: string
        }
        Update: {
          blocked_id?: string
          blocker_id?: string
          created_at?: string
        }
        Relationships: []
      }
      fan_zone_dm_messages: {
        Row: {
          body: string
          created_at: string
          id: string
          sender_id: string
          thread_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          created_at?: string
          id?: string
          sender_id: string
          thread_id: string
        }
        Update: {
          body?: string
          created_at?: string
          id?: string
          sender_id?: string
          thread_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fan_zone_dm_messages_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "fan_zone_dm_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      fan_zone_dm_thread_clears: {
        Row: {
          cleared_at: string
          thread_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cleared_at?: string
          thread_id: string
          user_id: string
        }
        Update: {
          cleared_at?: string
          thread_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fan_zone_dm_thread_clears_thread_id_fkey"
            columns: ["thread_id"]
            isOneToOne: false
            referencedRelation: "fan_zone_dm_threads"
            referencedColumns: ["id"]
          },
        ]
      }
      fan_zone_dm_threads: {
        Row: {
          created_at: string
          id: string
          last_message_at: string | null
          last_read_high: string | null
          last_read_low: string | null
          user_high: string
          user_low: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          last_message_at?: string | null
          last_read_high?: string | null
          last_read_low?: string | null
          user_high: string
          user_low: string
        }
        Update: {
          created_at?: string
          id?: string
          last_message_at?: string | null
          last_read_high?: string | null
          last_read_low?: string | null
          user_high?: string
          user_low?: string
        }
        Relationships: []
      }
      fan_zone_friendships: {
        Row: {
          addressee_id: string
          created_at: string
          id: string
          requester_id: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          addressee_id: string
          created_at?: string
          id?: string
          requester_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          addressee_id?: string
          created_at?: string
          id?: string
          requester_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      fan_zone_members: {
        Row: {
          bio: string | null
          decided_at: string | null
          decided_by: string | null
          fan_alias: string | null
          fan_avatar_url: string | null
          fav_player: string | null
          hide_friends: boolean
          is_private: boolean
          matchday_memory: string | null
          note: string | null
          privacy_audience: string
          reason: string | null
          requested_at: string
          status: Database["public"]["Enums"]["fan_zone_status"]
          supporter_since: number | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          bio?: string | null
          decided_at?: string | null
          decided_by?: string | null
          fan_alias?: string | null
          fan_avatar_url?: string | null
          fav_player?: string | null
          hide_friends?: boolean
          is_private?: boolean
          matchday_memory?: string | null
          note?: string | null
          privacy_audience?: string
          reason?: string | null
          requested_at?: string
          status?: Database["public"]["Enums"]["fan_zone_status"]
          supporter_since?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          bio?: string | null
          decided_at?: string | null
          decided_by?: string | null
          fan_alias?: string | null
          fan_avatar_url?: string | null
          fav_player?: string | null
          hide_friends?: boolean
          is_private?: boolean
          matchday_memory?: string | null
          note?: string | null
          privacy_audience?: string
          reason?: string | null
          requested_at?: string
          status?: Database["public"]["Enums"]["fan_zone_status"]
          supporter_since?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      fan_zone_mod_actions: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          expires_at: string | null
          id: string
          reason: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          expires_at?: string | null
          id?: string
          reason?: string | null
          user_id: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          expires_at?: string | null
          id?: string
          reason?: string | null
          user_id?: string
        }
        Relationships: []
      }
      fan_zone_mutes: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          muted_by: string | null
          reason: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at: string
          id?: string
          muted_by?: string | null
          reason: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          muted_by?: string | null
          reason?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      fan_zone_profile_viewers: {
        Row: {
          created_at: string
          id: string
          owner_id: string
          viewer_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          owner_id: string
          viewer_id: string
        }
        Update: {
          created_at?: string
          id?: string
          owner_id?: string
          viewer_id?: string
        }
        Relationships: []
      }
      fantasy_club_transfers: {
        Row: {
          created_at: string
          direction: string
          fee: string | null
          id: string
          note: string | null
          other_club: string | null
          player_id: string | null
          player_name: string
          transfer_date: string
          updated_at: string
          window_label: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          direction: string
          fee?: string | null
          id?: string
          note?: string | null
          other_club?: string | null
          player_id?: string | null
          player_name: string
          transfer_date?: string
          updated_at?: string
          window_label?: string | null
        }
        Update: {
          created_at?: string
          direction?: string
          fee?: string | null
          id?: string
          note?: string | null
          other_club?: string | null
          player_id?: string | null
          player_name?: string
          transfer_date?: string
          updated_at?: string
          window_label?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fantasy_club_transfers_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "fantasy_players"
            referencedColumns: ["id"]
          },
        ]
      }
      fantasy_entrants: {
        Row: {
          created_at: string
          free_transfers: number
          team_name: string
          updated_at: string
          user_id: string
          wildcard_used: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          free_transfers?: number
          team_name?: string
          updated_at?: string
          user_id: string
          wildcard_used?: boolean
        }
        Update: {
          created_at?: string
          free_transfers?: number
          team_name?: string
          updated_at?: string
          user_id?: string
          wildcard_used?: boolean
        }
        Relationships: []
      }
      fantasy_gameweeks: {
        Row: {
          created_at: string
          fixture_id: string
          gw_number: number
          id: string
          lock_at: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          fixture_id: string
          gw_number: number
          id?: string
          lock_at: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          fixture_id?: string
          gw_number?: number
          id?: string
          lock_at?: string
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fantasy_gameweeks_fixture_id_fkey"
            columns: ["fixture_id"]
            isOneToOne: true
            referencedRelation: "boro_fixtures"
            referencedColumns: ["id"]
          },
        ]
      }
      fantasy_guest_entrants: {
        Row: {
          created_at: string
          display_name: string
          email: string
          free_transfers: number
          id: string
          pin_hash: string
          pin_reset_expires_at: string | null
          pin_reset_hash: string | null
          pin_salt: string
          team_name: string
          updated_at: string
          wildcard_used: boolean
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name: string
          email: string
          free_transfers?: number
          id?: string
          pin_hash: string
          pin_reset_expires_at?: string | null
          pin_reset_hash?: string | null
          pin_salt: string
          team_name?: string
          updated_at?: string
          wildcard_used?: boolean
        }
        Update: {
          created_at?: string
          display_name?: string
          email?: string
          free_transfers?: number
          id?: string
          pin_hash?: string
          pin_reset_expires_at?: string | null
          pin_reset_hash?: string | null
          pin_salt?: string
          team_name?: string
          updated_at?: string
          wildcard_used?: boolean
        }
        Relationships: []
      }
      fantasy_player_stats: {
        Row: {
          accurate_long_balls: number
          accurate_passes: number
          assists: number
          big_chances_created: number
          big_chances_missed: number
          bonus: number
          created_at: string
          crosses_claimed: number
          defensive_interventions: number
          duels_won: number
          fixture_id: string
          fouls_committed: number
          fouls_suffered: number
          goals: number
          goals_conceded: number
          id: string
          keeper_sweepers: number
          minutes: number
          offsides: number
          own_goals: number
          pass_pct: number
          passes: number
          pens_missed: number
          pens_saved: number
          player_id: string
          points: number
          reds: number
          saves: number
          shots: number
          shots_faced: number
          shots_on_goal_against: number
          shots_on_target: number
          started: boolean | null
          touches: number
          unclaimed_crosses: number
          updated_at: string
          yellows: number
        }
        ComputedFields: never
        Insert: {
          accurate_long_balls?: number
          accurate_passes?: number
          assists?: number
          big_chances_created?: number
          big_chances_missed?: number
          bonus?: number
          created_at?: string
          crosses_claimed?: number
          defensive_interventions?: number
          duels_won?: number
          fixture_id: string
          fouls_committed?: number
          fouls_suffered?: number
          goals?: number
          goals_conceded?: number
          id?: string
          keeper_sweepers?: number
          minutes?: number
          offsides?: number
          own_goals?: number
          pass_pct?: number
          passes?: number
          pens_missed?: number
          pens_saved?: number
          player_id: string
          points?: number
          reds?: number
          saves?: number
          shots?: number
          shots_faced?: number
          shots_on_goal_against?: number
          shots_on_target?: number
          started?: boolean | null
          touches?: number
          unclaimed_crosses?: number
          updated_at?: string
          yellows?: number
        }
        Update: {
          accurate_long_balls?: number
          accurate_passes?: number
          assists?: number
          big_chances_created?: number
          big_chances_missed?: number
          bonus?: number
          created_at?: string
          crosses_claimed?: number
          defensive_interventions?: number
          duels_won?: number
          fixture_id?: string
          fouls_committed?: number
          fouls_suffered?: number
          goals?: number
          goals_conceded?: number
          id?: string
          keeper_sweepers?: number
          minutes?: number
          offsides?: number
          own_goals?: number
          pass_pct?: number
          passes?: number
          pens_missed?: number
          pens_saved?: number
          player_id?: string
          points?: number
          reds?: number
          saves?: number
          shots?: number
          shots_faced?: number
          shots_on_goal_against?: number
          shots_on_target?: number
          started?: boolean | null
          touches?: number
          unclaimed_crosses?: number
          updated_at?: string
          yellows?: number
        }
        Relationships: [
          {
            foreignKeyName: "fantasy_player_stats_fixture_id_fkey"
            columns: ["fixture_id"]
            isOneToOne: false
            referencedRelation: "boro_fixtures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fantasy_player_stats_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "fantasy_players"
            referencedColumns: ["id"]
          },
        ]
      }
      fantasy_players: {
        Row: {
          alt_position: string | null
          created_at: string
          departed_at: string | null
          id: string
          in_25_squad: boolean
          injury_note: string | null
          injury_return: string | null
          injury_source: string | null
          injury_status: string
          injury_updated_at: string | null
          last_seen_at: string | null
          loan_club: string | null
          loan_from: string | null
          mfc_player_id: string | null
          name: string
          position: string
          shirt_number: number | null
          shirt_number_locked: boolean
          sort_order: number
          squad_level: string
          status: string
          status_locked: boolean
          updated_at: string
          value_m: number
        }
        ComputedFields: never
        Insert: {
          alt_position?: string | null
          created_at?: string
          departed_at?: string | null
          id?: string
          in_25_squad?: boolean
          injury_note?: string | null
          injury_return?: string | null
          injury_source?: string | null
          injury_status?: string
          injury_updated_at?: string | null
          last_seen_at?: string | null
          loan_club?: string | null
          loan_from?: string | null
          mfc_player_id?: string | null
          name: string
          position: string
          shirt_number?: number | null
          shirt_number_locked?: boolean
          sort_order?: number
          squad_level?: string
          status?: string
          status_locked?: boolean
          updated_at?: string
          value_m?: number
        }
        Update: {
          alt_position?: string | null
          created_at?: string
          departed_at?: string | null
          id?: string
          in_25_squad?: boolean
          injury_note?: string | null
          injury_return?: string | null
          injury_source?: string | null
          injury_status?: string
          injury_updated_at?: string | null
          last_seen_at?: string | null
          loan_club?: string | null
          loan_from?: string | null
          mfc_player_id?: string | null
          name?: string
          position?: string
          shirt_number?: number | null
          shirt_number_locked?: boolean
          sort_order?: number
          squad_level?: string
          status?: string
          status_locked?: boolean
          updated_at?: string
          value_m?: number
        }
        Relationships: []
      }
      fantasy_scoring_rules: {
        Row: {
          created_at: string
          enabled: boolean
          halves_for_subs: boolean
          key: string
          label: string
          per_n: number
          points: number
          positions: string[] | null
          sort_order: number
          special: string | null
          stat_column: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          enabled?: boolean
          halves_for_subs?: boolean
          key: string
          label: string
          per_n?: number
          points?: number
          positions?: string[] | null
          sort_order?: number
          special?: string | null
          stat_column?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          enabled?: boolean
          halves_for_subs?: boolean
          key?: string
          label?: string
          per_n?: number
          points?: number
          positions?: string[] | null
          sort_order?: number
          special?: string | null
          stat_column?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      fantasy_squad_final_reminders: {
        Row: {
          created_at: string
          entrant_id: string
          entrant_kind: string
          gameweek_id: string
          id: string
          recipient_email: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          entrant_id: string
          entrant_kind: string
          gameweek_id: string
          id?: string
          recipient_email: string
        }
        Update: {
          created_at?: string
          entrant_id?: string
          entrant_kind?: string
          gameweek_id?: string
          id?: string
          recipient_email?: string
        }
        Relationships: []
      }
      fantasy_squad_picks: {
        Row: {
          auto_subbed: boolean
          buy_value_m: number
          id: string
          is_starter: boolean
          lineup_swap_note: string | null
          lineup_swapped_at: string | null
          picked_position: string | null
          player_id: string
          points: number | null
          slot_order: number
          squad_id: string
        }
        ComputedFields: never
        Insert: {
          auto_subbed?: boolean
          buy_value_m?: number
          id?: string
          is_starter?: boolean
          lineup_swap_note?: string | null
          lineup_swapped_at?: string | null
          picked_position?: string | null
          player_id: string
          points?: number | null
          slot_order?: number
          squad_id: string
        }
        Update: {
          auto_subbed?: boolean
          buy_value_m?: number
          id?: string
          is_starter?: boolean
          lineup_swap_note?: string | null
          lineup_swapped_at?: string | null
          picked_position?: string | null
          player_id?: string
          points?: number | null
          slot_order?: number
          squad_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fantasy_squad_picks_player_id_fkey"
            columns: ["player_id"]
            isOneToOne: false
            referencedRelation: "fantasy_players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fantasy_squad_picks_squad_id_fkey"
            columns: ["squad_id"]
            isOneToOne: false
            referencedRelation: "fantasy_squads"
            referencedColumns: ["id"]
          },
        ]
      }
      fantasy_squad_reminders: {
        Row: {
          created_at: string
          entrant_id: string
          entrant_kind: string
          id: string
          recipient_email: string
          sent_date: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          entrant_id: string
          entrant_kind: string
          id?: string
          recipient_email: string
          sent_date: string
        }
        Update: {
          created_at?: string
          entrant_id?: string
          entrant_kind?: string
          id?: string
          recipient_email?: string
          sent_date?: string
        }
        Relationships: []
      }
      fantasy_squads: {
        Row: {
          captain_id: string | null
          created_at: string
          formation: string
          gameweek_id: string
          guest_id: string | null
          id: string
          points: number | null
          transfer_cost: number
          updated_at: string
          user_id: string | null
          vice_id: string | null
        }
        ComputedFields: never
        Insert: {
          captain_id?: string | null
          created_at?: string
          formation?: string
          gameweek_id: string
          guest_id?: string | null
          id?: string
          points?: number | null
          transfer_cost?: number
          updated_at?: string
          user_id?: string | null
          vice_id?: string | null
        }
        Update: {
          captain_id?: string | null
          created_at?: string
          formation?: string
          gameweek_id?: string
          guest_id?: string | null
          id?: string
          points?: number | null
          transfer_cost?: number
          updated_at?: string
          user_id?: string | null
          vice_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fantasy_squads_captain_id_fkey"
            columns: ["captain_id"]
            isOneToOne: false
            referencedRelation: "fantasy_players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fantasy_squads_gameweek_id_fkey"
            columns: ["gameweek_id"]
            isOneToOne: false
            referencedRelation: "fantasy_gameweeks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fantasy_squads_guest_id_fkey"
            columns: ["guest_id"]
            isOneToOne: false
            referencedRelation: "fantasy_guest_entrants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fantasy_squads_vice_id_fkey"
            columns: ["vice_id"]
            isOneToOne: false
            referencedRelation: "fantasy_players"
            referencedColumns: ["id"]
          },
        ]
      }
      fantasy_transfers: {
        Row: {
          cost: number
          created_at: string
          forced: boolean
          gameweek_id: string
          guest_id: string | null
          id: string
          in_player_id: string | null
          out_player_id: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          cost?: number
          created_at?: string
          forced?: boolean
          gameweek_id: string
          guest_id?: string | null
          id?: string
          in_player_id?: string | null
          out_player_id?: string | null
          user_id?: string | null
        }
        Update: {
          cost?: number
          created_at?: string
          forced?: boolean
          gameweek_id?: string
          guest_id?: string | null
          id?: string
          in_player_id?: string | null
          out_player_id?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fantasy_transfers_gameweek_id_fkey"
            columns: ["gameweek_id"]
            isOneToOne: false
            referencedRelation: "fantasy_gameweeks"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fantasy_transfers_guest_id_fkey"
            columns: ["guest_id"]
            isOneToOne: false
            referencedRelation: "fantasy_guest_entrants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fantasy_transfers_in_player_id_fkey"
            columns: ["in_player_id"]
            isOneToOne: false
            referencedRelation: "fantasy_players"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fantasy_transfers_out_player_id_fkey"
            columns: ["out_player_id"]
            isOneToOne: false
            referencedRelation: "fantasy_players"
            referencedColumns: ["id"]
          },
        ]
      }
      forum_board_affiliate_banners: {
        Row: {
          banner_id: string
          board_id: string
          created_at: string
        }
        ComputedFields: never
        Insert: {
          banner_id: string
          board_id: string
          created_at?: string
        }
        Update: {
          banner_id?: string
          board_id?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "forum_board_affiliate_banners_banner_id_fkey"
            columns: ["banner_id"]
            isOneToOne: false
            referencedRelation: "affiliate_banners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "forum_board_affiliate_banners_board_id_fkey"
            columns: ["board_id"]
            isOneToOne: false
            referencedRelation: "forum_boards"
            referencedColumns: ["id"]
          },
        ]
      }
      forum_board_moderators: {
        Row: {
          board_id: string
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          board_id: string
          created_at?: string
          user_id: string
        }
        Update: {
          board_id?: string
          created_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "forum_board_moderators_board_id_fkey"
            columns: ["board_id"]
            isOneToOne: false
            referencedRelation: "forum_boards"
            referencedColumns: ["id"]
          },
        ]
      }
      forum_board_permissions: {
        Row: {
          board_id: string
          can_create_topic: boolean
          can_reply: boolean
          can_view: boolean
          created_at: string
          role: Database["public"]["Enums"]["app_role"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          board_id: string
          can_create_topic?: boolean
          can_reply?: boolean
          can_view?: boolean
          created_at?: string
          role: Database["public"]["Enums"]["app_role"]
          updated_at?: string
        }
        Update: {
          board_id?: string
          can_create_topic?: boolean
          can_reply?: boolean
          can_view?: boolean
          created_at?: string
          role?: Database["public"]["Enums"]["app_role"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "forum_board_permissions_board_id_fkey"
            columns: ["board_id"]
            isOneToOne: false
            referencedRelation: "forum_boards"
            referencedColumns: ["id"]
          },
        ]
      }
      forum_boards: {
        Row: {
          affiliate_banner_alt: string | null
          affiliate_banner_id: string | null
          affiliate_banner_link: string | null
          affiliate_banner_url: string | null
          created_at: string
          description: string
          icon: string
          id: string
          is_locked: boolean
          is_pinned: boolean
          last_post_at: string | null
          last_post_by: string | null
          last_topic_id: string | null
          name: string
          post_count: number
          slug: string
          sort_order: number
          topic_count: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          affiliate_banner_alt?: string | null
          affiliate_banner_id?: string | null
          affiliate_banner_link?: string | null
          affiliate_banner_url?: string | null
          created_at?: string
          description?: string
          icon?: string
          id?: string
          is_locked?: boolean
          is_pinned?: boolean
          last_post_at?: string | null
          last_post_by?: string | null
          last_topic_id?: string | null
          name: string
          post_count?: number
          slug: string
          sort_order?: number
          topic_count?: number
          updated_at?: string
        }
        Update: {
          affiliate_banner_alt?: string | null
          affiliate_banner_id?: string | null
          affiliate_banner_link?: string | null
          affiliate_banner_url?: string | null
          created_at?: string
          description?: string
          icon?: string
          id?: string
          is_locked?: boolean
          is_pinned?: boolean
          last_post_at?: string | null
          last_post_by?: string | null
          last_topic_id?: string | null
          name?: string
          post_count?: number
          slug?: string
          sort_order?: number
          topic_count?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "forum_boards_affiliate_banner_id_fkey"
            columns: ["affiliate_banner_id"]
            isOneToOne: false
            referencedRelation: "affiliate_banners"
            referencedColumns: ["id"]
          },
        ]
      }
      forum_new_content_reads: {
        Row: {
          last_viewed_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          last_viewed_at?: string
          user_id: string
        }
        Update: {
          last_viewed_at?: string
          user_id?: string
        }
        Relationships: []
      }
      forum_poll_options: {
        Row: {
          created_at: string
          id: string
          label: string
          poll_id: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          label: string
          poll_id: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          id?: string
          label?: string
          poll_id?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "forum_poll_options_poll_id_fkey"
            columns: ["poll_id"]
            isOneToOne: false
            referencedRelation: "forum_polls"
            referencedColumns: ["id"]
          },
        ]
      }
      forum_poll_votes: {
        Row: {
          created_at: string
          option_id: string
          poll_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          option_id: string
          poll_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          option_id?: string
          poll_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "forum_poll_votes_option_id_fkey"
            columns: ["option_id"]
            isOneToOne: false
            referencedRelation: "forum_poll_options"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "forum_poll_votes_poll_id_fkey"
            columns: ["poll_id"]
            isOneToOne: false
            referencedRelation: "forum_polls"
            referencedColumns: ["id"]
          },
        ]
      }
      forum_polls: {
        Row: {
          allow_multiple: boolean
          closes_at: string | null
          created_at: string
          created_by: string
          id: string
          question: string
          topic_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          allow_multiple?: boolean
          closes_at?: string | null
          created_at?: string
          created_by: string
          id?: string
          question: string
          topic_id: string
          updated_at?: string
        }
        Update: {
          allow_multiple?: boolean
          closes_at?: string | null
          created_at?: string
          created_by?: string
          id?: string
          question?: string
          topic_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "forum_polls_topic_id_fkey"
            columns: ["topic_id"]
            isOneToOne: true
            referencedRelation: "forum_topics"
            referencedColumns: ["id"]
          },
        ]
      }
      forum_post_edits: {
        Row: {
          edited_at: string
          edited_by: string
          id: string
          post_id: string
          previous_body: string
        }
        ComputedFields: never
        Insert: {
          edited_at?: string
          edited_by: string
          id?: string
          post_id: string
          previous_body: string
        }
        Update: {
          edited_at?: string
          edited_by?: string
          id?: string
          post_id?: string
          previous_body?: string
        }
        Relationships: [
          {
            foreignKeyName: "forum_post_edits_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "forum_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      forum_post_reactions: {
        Row: {
          created_at: string
          emoji: string
          post_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          emoji: string
          post_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          emoji?: string
          post_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "forum_post_reactions_post_id_fkey"
            columns: ["post_id"]
            isOneToOne: false
            referencedRelation: "forum_posts"
            referencedColumns: ["id"]
          },
        ]
      }
      forum_posts: {
        Row: {
          author_id: string
          body: string
          created_at: string
          edited_at: string | null
          edited_by: string | null
          id: string
          is_op: boolean
          is_pinned: boolean
          quote_of: string | null
          topic_id: string
        }
        ComputedFields: never
        Insert: {
          author_id: string
          body: string
          created_at?: string
          edited_at?: string | null
          edited_by?: string | null
          id?: string
          is_op?: boolean
          is_pinned?: boolean
          quote_of?: string | null
          topic_id: string
        }
        Update: {
          author_id?: string
          body?: string
          created_at?: string
          edited_at?: string | null
          edited_by?: string | null
          id?: string
          is_op?: boolean
          is_pinned?: boolean
          quote_of?: string | null
          topic_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "forum_posts_quote_of_fkey"
            columns: ["quote_of"]
            isOneToOne: false
            referencedRelation: "forum_posts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "forum_posts_topic_id_fkey"
            columns: ["topic_id"]
            isOneToOne: false
            referencedRelation: "forum_topics"
            referencedColumns: ["id"]
          },
        ]
      }
      forum_topic_reads: {
        Row: {
          last_post_id: string | null
          last_read_at: string
          topic_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          last_post_id?: string | null
          last_read_at?: string
          topic_id: string
          user_id: string
        }
        Update: {
          last_post_id?: string | null
          last_read_at?: string
          topic_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "forum_topic_reads_topic_id_fkey"
            columns: ["topic_id"]
            isOneToOne: false
            referencedRelation: "forum_topics"
            referencedColumns: ["id"]
          },
        ]
      }
      forum_topics: {
        Row: {
          author_id: string
          board_id: string
          created_at: string
          id: string
          is_locked: boolean
          is_sticky: boolean
          last_post_at: string
          last_post_by: string | null
          reply_count: number
          title: string
          updated_at: string
          view_count: number
        }
        ComputedFields: never
        Insert: {
          author_id: string
          board_id: string
          created_at?: string
          id?: string
          is_locked?: boolean
          is_sticky?: boolean
          last_post_at?: string
          last_post_by?: string | null
          reply_count?: number
          title: string
          updated_at?: string
          view_count?: number
        }
        Update: {
          author_id?: string
          board_id?: string
          created_at?: string
          id?: string
          is_locked?: boolean
          is_sticky?: boolean
          last_post_at?: string
          last_post_by?: string | null
          reply_count?: number
          title?: string
          updated_at?: string
          view_count?: number
        }
        Relationships: [
          {
            foreignKeyName: "forum_topics_board_id_fkey"
            columns: ["board_id"]
            isOneToOne: false
            referencedRelation: "forum_boards"
            referencedColumns: ["id"]
          },
        ]
      }
      friendships: {
        Row: {
          addressee_id: string
          created_at: string
          id: string
          requester_id: string
          status: Database["public"]["Enums"]["friendship_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          addressee_id: string
          created_at?: string
          id?: string
          requester_id: string
          status?: Database["public"]["Enums"]["friendship_status"]
          updated_at?: string
        }
        Update: {
          addressee_id?: string
          created_at?: string
          id?: string
          requester_id?: string
          status?: Database["public"]["Enums"]["friendship_status"]
          updated_at?: string
        }
        Relationships: []
      }
      gate_applications: {
        Row: {
          created_at: string
          id: string
          reason: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: Database["public"]["Enums"]["gate_status"]
          ticket_number: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["gate_status"]
          ticket_number?: number
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: Database["public"]["Enums"]["gate_status"]
          ticket_number?: number
          user_id?: string
        }
        Relationships: []
      }
      helper_activator_releases: {
        Row: {
          asset_url: string
          content_type: string
          file_name: string
          file_size: number
          platform: string
          updated_at: string
          version: string
        }
        ComputedFields: never
        Insert: {
          asset_url: string
          content_type?: string
          file_name: string
          file_size: number
          platform: string
          updated_at?: string
          version: string
        }
        Update: {
          asset_url?: string
          content_type?: string
          file_name?: string
          file_size?: number
          platform?: string
          updated_at?: string
          version?: string
        }
        Relationships: []
      }
      hero_boxes: {
        Row: {
          description: string
          icon_url: string | null
          id: string
          position: number
          title: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          description?: string
          icon_url?: string | null
          id?: string
          position: number
          title?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          description?: string
          icon_url?: string | null
          id?: string
          position?: number
          title?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      holiday_requests: {
        Row: {
          created_at: string
          decision_reason: string | null
          end_date: string
          id: string
          reason: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          start_date: string
          status: Database["public"]["Enums"]["request_status"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          decision_reason?: string | null
          end_date: string
          id?: string
          reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          start_date: string
          status?: Database["public"]["Enums"]["request_status"]
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          decision_reason?: string | null
          end_date?: string
          id?: string
          reason?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          start_date?: string
          status?: Database["public"]["Enums"]["request_status"]
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      home_quick_link_order: {
        Row: {
          key: string
          sort_order: number
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          key: string
          sort_order?: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          key?: string
          sort_order?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      install_blogs: {
        Row: {
          badge: string | null
          body: string | null
          category_id: string
          created_at: string
          created_by: string | null
          excerpt: string | null
          file_mime: string | null
          file_name: string | null
          file_path: string | null
          file_size: number | null
          id: string
          image_url: string | null
          pdf_url: string | null
          published: boolean
          sort_order: number
          title: string
          updated_at: string
          video_steps: NonNullable<Json>
          video_url: string | null
        }
        ComputedFields: never
        Insert: {
          badge?: string | null
          body?: string | null
          category_id: string
          created_at?: string
          created_by?: string | null
          excerpt?: string | null
          file_mime?: string | null
          file_name?: string | null
          file_path?: string | null
          file_size?: number | null
          id?: string
          image_url?: string | null
          pdf_url?: string | null
          published?: boolean
          sort_order?: number
          title: string
          updated_at?: string
          video_steps?: NonNullable<Json>
          video_url?: string | null
        }
        Update: {
          badge?: string | null
          body?: string | null
          category_id?: string
          created_at?: string
          created_by?: string | null
          excerpt?: string | null
          file_mime?: string | null
          file_name?: string | null
          file_path?: string | null
          file_size?: number | null
          id?: string
          image_url?: string | null
          pdf_url?: string | null
          published?: boolean
          sort_order?: number
          title?: string
          updated_at?: string
          video_steps?: NonNullable<Json>
          video_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "install_blogs_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "install_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      install_categories: {
        Row: {
          created_at: string
          id: string
          name: string
          slug: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          slug: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          slug?: string
          sort_order?: number
        }
        Relationships: []
      }
      internal_push_auth: {
        Row: {
          id: number
          secret: string
        }
        ComputedFields: never
        Insert: {
          id: number
          secret: string
        }
        Update: {
          id?: number
          secret?: string
        }
        Relationships: []
      }
      invites: {
        Row: {
          code: string
          created_at: string
          created_by: string
          id: string
          referral_bonus_paid: boolean
          referral_bonus_paid_at: string | null
          referral_bonus_paid_by: string | null
          used_at: string | null
          used_by: string | null
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          created_by: string
          id?: string
          referral_bonus_paid?: boolean
          referral_bonus_paid_at?: string | null
          referral_bonus_paid_by?: string | null
          used_at?: string | null
          used_by?: string | null
        }
        Update: {
          code?: string
          created_at?: string
          created_by?: string
          id?: string
          referral_bonus_paid?: boolean
          referral_bonus_paid_at?: string | null
          referral_bonus_paid_by?: string | null
          used_at?: string | null
          used_by?: string | null
        }
        Relationships: []
      }
      kb_article_ratings: {
        Row: {
          article_id: string
          created_at: string
          id: string
          rating: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          article_id: string
          created_at?: string
          id?: string
          rating: number
          updated_at?: string
          user_id: string
        }
        Update: {
          article_id?: string
          created_at?: string
          id?: string
          rating?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "kb_article_ratings_article_id_fkey"
            columns: ["article_id"]
            isOneToOne: false
            referencedRelation: "kb_articles"
            referencedColumns: ["id"]
          },
        ]
      }
      kb_articles: {
        Row: {
          badge: string | null
          body: string | null
          category_id: string
          created_at: string
          created_by: string | null
          excerpt: string | null
          id: string
          image_url: string | null
          published: boolean
          slug: string
          sort_order: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          badge?: string | null
          body?: string | null
          category_id: string
          created_at?: string
          created_by?: string | null
          excerpt?: string | null
          id?: string
          image_url?: string | null
          published?: boolean
          slug: string
          sort_order?: number
          title: string
          updated_at?: string
        }
        Update: {
          badge?: string | null
          body?: string | null
          category_id?: string
          created_at?: string
          created_by?: string | null
          excerpt?: string | null
          id?: string
          image_url?: string | null
          published?: boolean
          slug?: string
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "kb_articles_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "kb_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      kb_categories: {
        Row: {
          created_at: string
          icon: string
          id: string
          name: string
          slug: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          icon?: string
          id?: string
          name: string
          slug: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          icon?: string
          id?: string
          name?: string
          slug?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      manual_credential_access: {
        Row: {
          attempts: number
          code_expires_at: string | null
          code_hash: string | null
          email_key: string
          pin_attempts: number
          pin_hash: string | null
          pin_locked_until: string | null
          pin_must_change: boolean
          pin_salt: string | null
          session_expires_at: string | null
          session_hash: string | null
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          code_expires_at?: string | null
          code_hash?: string | null
          email_key: string
          pin_attempts?: number
          pin_hash?: string | null
          pin_locked_until?: string | null
          pin_must_change?: boolean
          pin_salt?: string | null
          session_expires_at?: string | null
          session_hash?: string | null
        }
        Update: {
          attempts?: number
          code_expires_at?: string | null
          code_hash?: string | null
          email_key?: string
          pin_attempts?: number
          pin_hash?: string | null
          pin_locked_until?: string | null
          pin_must_change?: boolean
          pin_salt?: string | null
          session_expires_at?: string | null
          session_hash?: string | null
        }
        Relationships: []
      }
      manual_credential_throttles: {
        Row: {
          hits: number
          key: string
          window_start: string
        }
        ComputedFields: never
        Insert: {
          hits?: number
          key: string
          window_start?: string
        }
        Update: {
          hits?: number
          key?: string
          window_start?: string
        }
        Relationships: []
      }
      manual_customer_merges: {
        Row: {
          manual_customer_id: string
          merged_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          manual_customer_id: string
          merged_at?: string
          user_id: string
        }
        Update: {
          manual_customer_id?: string
          merged_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "manual_customer_merges_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      manual_customer_names: {
        Row: {
          customer_id: string
          name: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          customer_id: string
          name: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          customer_id?: string
          name?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      manual_name_customers: {
        Row: {
          created_at: string
          created_by: string | null
          email: string | null
          id: string
          name: string
          subscription_expiry_date: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          email?: string | null
          id?: string
          name: string
          subscription_expiry_date?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          email?: string | null
          id?: string
          name?: string
          subscription_expiry_date?: string | null
        }
        Relationships: []
      }
      manually_added_customers: {
        Row: {
          created_at: string
          created_by: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "manually_added_customers_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      message_reactions: {
        Row: {
          created_at: string
          emoji: string
          id: string
          message_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          emoji: string
          id?: string
          message_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          emoji?: string
          id?: string
          message_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "message_reactions_message_id_fkey"
            columns: ["message_id"]
            isOneToOne: false
            referencedRelation: "chat_messages"
            referencedColumns: ["id"]
          },
        ]
      }
      mfa_reset_log: {
        Row: {
          created_at: string
          id: string
          reason: string | null
          reset_by: string
          target_user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          reason?: string | null
          reset_by: string
          target_user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          reason?: string | null
          reset_by?: string
          target_user_id?: string
        }
        Relationships: []
      }
      nameplates: {
        Row: {
          animation_class: string | null
          created_at: string
          description: string | null
          gradient_css: string | null
          id: string
          image_url: string | null
          is_active: boolean
          is_free: boolean
          name: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          animation_class?: string | null
          created_at?: string
          description?: string | null
          gradient_css?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          is_free?: boolean
          name: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          animation_class?: string | null
          created_at?: string
          description?: string | null
          gradient_css?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          is_free?: boolean
          name?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      nav_order: {
        Row: {
          key: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          key: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          key?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      new_content_posts: {
        Row: {
          attachments: NonNullable<Json>
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          kind: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attachments?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          kind: string
          title: string
          updated_at?: string
        }
        Update: {
          attachments?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          kind?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      new_content_reads: {
        Row: {
          post_id: string
          read_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          post_id: string
          read_at?: string
          user_id: string
        }
        Update: {
          post_id?: string
          read_at?: string
          user_id?: string
        }
        Relationships: []
      }
      new_content_section_reads: {
        Row: {
          read_at: string
          section: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          read_at: string
          section: string
          user_id: string
        }
        Update: {
          read_at?: string
          section?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "new_content_section_reads_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      new_content_tv_seen: {
        Row: {
          kind: string
          provider_id: string
        }
        ComputedFields: never
        Insert: {
          kind: string
          provider_id: string
        }
        Update: {
          kind?: string
          provider_id?: string
        }
        Relationships: []
      }
      new_content_tv_state: {
        Row: {
          baseline_at: string | null
          id: number
          last_count: number
        }
        ComputedFields: never
        Insert: {
          baseline_at?: string | null
          id: number
          last_count?: number
        }
        Update: {
          baseline_at?: string | null
          id?: number
          last_count?: number
        }
        Relationships: []
      }
      notification_channel_prefs: {
        Row: {
          browser: boolean
          category: string
          phone: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          browser?: boolean
          category: string
          phone?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          browser?: boolean
          category?: string
          phone?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      notification_log: {
        Row: {
          channel: string
          created_at: string
          error: string | null
          id: string
          kind: string
          message: string | null
          status: string
          target_id: string | null
        }
        ComputedFields: never
        Insert: {
          channel: string
          created_at?: string
          error?: string | null
          id?: string
          kind: string
          message?: string | null
          status: string
          target_id?: string | null
        }
        Update: {
          channel?: string
          created_at?: string
          error?: string | null
          id?: string
          kind?: string
          message?: string | null
          status?: string
          target_id?: string | null
        }
        Relationships: []
      }
      notification_settings: {
        Row: {
          id: boolean
          notify_orders: boolean
          notify_signups: boolean
          notify_tickets: boolean
          telegram_chat_id: string | null
          updated_at: string
          whatsapp_from: string | null
          whatsapp_to: string | null
        }
        ComputedFields: never
        Insert: {
          id?: boolean
          notify_orders?: boolean
          notify_signups?: boolean
          notify_tickets?: boolean
          telegram_chat_id?: string | null
          updated_at?: string
          whatsapp_from?: string | null
          whatsapp_to?: string | null
        }
        Update: {
          id?: boolean
          notify_orders?: boolean
          notify_signups?: boolean
          notify_tickets?: boolean
          telegram_chat_id?: string | null
          updated_at?: string
          whatsapp_from?: string | null
          whatsapp_to?: string | null
        }
        Relationships: []
      }
      notification_sound_overrides: {
        Row: {
          sound_key: string
          updated_at: string
          updated_by: string | null
          url: string
        }
        ComputedFields: never
        Insert: {
          sound_key: string
          updated_at?: string
          updated_by?: string | null
          url: string
        }
        Update: {
          sound_key?: string
          updated_at?: string
          updated_by?: string | null
          url?: string
        }
        Relationships: []
      }
      order_change_signals: {
        Row: {
          changed_at: string
          id: number
        }
        ComputedFields: never
        Insert: {
          changed_at?: string
          id?: number
        }
        Update: {
          changed_at?: string
          id?: number
        }
        Relationships: []
      }
      order_checkout_links: {
        Row: {
          account_setup_at: string | null
          account_setup_by: string | null
          account_setup_started_at: string | null
          account_setup_started_by: string | null
          claimed_by: string | null
          created_at: string
          customer_kind: string
          order_id: string
          password: string
          payment_lock_until: string | null
          payment_sent_at: string | null
          qd_code_id: string | null
          renewal_account_id: string | null
          renewal_applied_at: string | null
          renewal_credential_id: string | null
          renewal_customer_id: string | null
          skip_registration: boolean
          square_attempt_key: string | null
          subscription_expiry_at: string | null
          token: string
        }
        ComputedFields: never
        Insert: {
          account_setup_at?: string | null
          account_setup_by?: string | null
          account_setup_started_at?: string | null
          account_setup_started_by?: string | null
          claimed_by?: string | null
          created_at?: string
          customer_kind?: string
          order_id: string
          password: string
          payment_lock_until?: string | null
          payment_sent_at?: string | null
          qd_code_id?: string | null
          renewal_account_id?: string | null
          renewal_applied_at?: string | null
          renewal_credential_id?: string | null
          renewal_customer_id?: string | null
          skip_registration?: boolean
          square_attempt_key?: string | null
          subscription_expiry_at?: string | null
          token: string
        }
        Update: {
          account_setup_at?: string | null
          account_setup_by?: string | null
          account_setup_started_at?: string | null
          account_setup_started_by?: string | null
          claimed_by?: string | null
          created_at?: string
          customer_kind?: string
          order_id?: string
          password?: string
          payment_lock_until?: string | null
          payment_sent_at?: string | null
          qd_code_id?: string | null
          renewal_account_id?: string | null
          renewal_applied_at?: string | null
          renewal_credential_id?: string | null
          renewal_customer_id?: string | null
          skip_registration?: boolean
          square_attempt_key?: string | null
          subscription_expiry_at?: string | null
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_checkout_links_qd_code_id_fkey"
            columns: ["qd_code_id"]
            isOneToOne: false
            referencedRelation: "qd_dns_codes"
            referencedColumns: ["id"]
          },
        ]
      }
      order_invoices: {
        Row: {
          amount_cents: number
          created_at: string
          created_by: string | null
          currency: string
          id: string
          invoice_number: string | null
          last_synced_at: string | null
          order_id: string
          paid_at: string | null
          public_url: string | null
          square_invoice_id: string | null
          square_order_id: string | null
          status: string
          stripe_invoice_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_cents?: number
          created_at?: string
          created_by?: string | null
          currency?: string
          id?: string
          invoice_number?: string | null
          last_synced_at?: string | null
          order_id: string
          paid_at?: string | null
          public_url?: string | null
          square_invoice_id?: string | null
          square_order_id?: string | null
          status?: string
          stripe_invoice_id?: string | null
          updated_at?: string
        }
        Update: {
          amount_cents?: number
          created_at?: string
          created_by?: string | null
          currency?: string
          id?: string
          invoice_number?: string | null
          last_synced_at?: string | null
          order_id?: string
          paid_at?: string | null
          public_url?: string | null
          square_invoice_id?: string | null
          square_order_id?: string | null
          status?: string
          stripe_invoice_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      order_items: {
        Row: {
          created_at: string
          id: string
          order_id: string
          product_id: string | null
          product_name: string
          quantity: number
          unit_cost_cents: number | null
          unit_price_cents: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          order_id: string
          product_id?: string | null
          product_name: string
          quantity: number
          unit_cost_cents?: number | null
          unit_price_cents: number
        }
        Update: {
          created_at?: string
          id?: string
          order_id?: string
          product_id?: string | null
          product_name?: string
          quantity?: number
          unit_cost_cents?: number | null
          unit_price_cents?: number
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      order_messages: {
        Row: {
          content: string
          created_at: string
          id: string
          order_id: string
          sender_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          order_id: string
          sender_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          order_id?: string
          sender_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_messages_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      order_panel_skips: {
        Row: {
          created_at: string
          created_by: string | null
          order_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          order_id: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          order_id?: string
        }
        Relationships: []
      }
      order_payments: {
        Row: {
          amount_cents: number
          card_brand: string | null
          created_at: string
          created_by: string | null
          currency: string
          id: string
          last_4: string | null
          order_id: string
          provider: string
          provider_fee_cents: number | null
          provider_payment_id: string | null
          receipt_url: string | null
          square_payment_id: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          card_brand?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string
          id?: string
          last_4?: string | null
          order_id: string
          provider?: string
          provider_fee_cents?: number | null
          provider_payment_id?: string | null
          receipt_url?: string | null
          square_payment_id?: string | null
          status: string
          updated_at?: string
        }
        Update: {
          amount_cents?: number
          card_brand?: string | null
          created_at?: string
          created_by?: string | null
          currency?: string
          id?: string
          last_4?: string | null
          order_id?: string
          provider?: string
          provider_fee_cents?: number | null
          provider_payment_id?: string | null
          receipt_url?: string | null
          square_payment_id?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_payments_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      order_provisioning: {
        Row: {
          created_at: string
          created_by: string | null
          error: string | null
          exp_date: string | null
          kind: string
          order_id: string
          package_id: string | null
          panel_line_id: string | null
          panel_password: string | null
          panel_username: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          error?: string | null
          exp_date?: string | null
          kind: string
          order_id: string
          package_id?: string | null
          panel_line_id?: string | null
          panel_password?: string | null
          panel_username?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          error?: string | null
          exp_date?: string | null
          kind?: string
          order_id?: string
          package_id?: string | null
          panel_line_id?: string | null
          panel_password?: string | null
          panel_username?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      order_referrals: {
        Row: {
          captured_at: string
          order_id: string
          referrer_name: string
          referrer_user_id: string
        }
        ComputedFields: never
        Insert: {
          captured_at?: string
          order_id: string
          referrer_name: string
          referrer_user_id: string
        }
        Update: {
          captured_at?: string
          order_id?: string
          referrer_name?: string
          referrer_user_id?: string
        }
        Relationships: []
      }
      order_remote_setup: {
        Row: {
          app_checked_at: string | null
          app_checks: NonNullable<Json>
          checks_used_at: string | null
          completed_at: string | null
          device: string
          order_id: string
          pending_session_id: string | null
          setup_code_expires_at: string | null
          setup_code_hash: string | null
          updated_at: string
          verified_session_id: string | null
        }
        ComputedFields: never
        Insert: {
          app_checked_at?: string | null
          app_checks?: NonNullable<Json>
          checks_used_at?: string | null
          completed_at?: string | null
          device: string
          order_id: string
          pending_session_id?: string | null
          setup_code_expires_at?: string | null
          setup_code_hash?: string | null
          updated_at?: string
          verified_session_id?: string | null
        }
        Update: {
          app_checked_at?: string | null
          app_checks?: NonNullable<Json>
          checks_used_at?: string | null
          completed_at?: string | null
          device?: string
          order_id?: string
          pending_session_id?: string | null
          setup_code_expires_at?: string | null
          setup_code_hash?: string | null
          updated_at?: string
          verified_session_id?: string | null
        }
        Relationships: []
      }
      order_support_session_messages: {
        Row: {
          content: string
          created_at: string
          id: string
          sender: string
          session_id: string
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string
          id?: string
          sender: string
          session_id: string
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          sender?: string
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_support_session_messages_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "order_support_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      order_support_sessions: {
        Row: {
          created_at: string
          ended_at: string | null
          ended_by: string | null
          id: string
          joined_at: string | null
          joined_by: string | null
          order_id: string
          requested_at: string
          staff_note: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          ended_at?: string | null
          ended_by?: string | null
          id?: string
          joined_at?: string | null
          joined_by?: string | null
          order_id: string
          requested_at?: string
          staff_note?: string | null
          status?: string
        }
        Update: {
          created_at?: string
          ended_at?: string | null
          ended_by?: string | null
          id?: string
          joined_at?: string | null
          joined_by?: string | null
          order_id?: string
          requested_at?: string
          staff_note?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_support_sessions_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      packages_faqs: {
        Row: {
          answer: string
          created_at: string
          id: string
          question: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          answer: string
          created_at?: string
          id?: string
          question: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          answer?: string
          created_at?: string
          id?: string
          question?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      packages_tiers: {
        Row: {
          created_at: string
          featured: boolean
          features: string[]
          id: string
          name: string
          sort_order: number
          tagline: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          featured?: boolean
          features?: string[]
          id?: string
          name: string
          sort_order?: number
          tagline?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          featured?: boolean
          features?: string[]
          id?: string
          name?: string
          sort_order?: number
          tagline?: string
          updated_at?: string
        }
        Relationships: []
      }
      page_permissions: {
        Row: {
          allowed_roles: Database["public"]["Enums"]["app_role"][]
          label: string
          page_key: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          allowed_roles?: Database["public"]["Enums"]["app_role"][]
          label: string
          page_key: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          allowed_roles?: Database["public"]["Enums"]["app_role"][]
          label?: string
          page_key?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      password_change_required: {
        Row: {
          created_at: string
          reason: string | null
          set_by: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          reason?: string | null
          set_by?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          reason?: string | null
          set_by?: string | null
          user_id?: string
        }
        Relationships: []
      }
      pay_by_bank_banks: {
        Row: {
          checked_at: string
          name: string
        }
        ComputedFields: never
        Insert: {
          checked_at?: string
          name: string
        }
        Update: {
          checked_at?: string
          name?: string
        }
        Relationships: []
      }
      player_2fa_resets: {
        Row: {
          closed_at: string | null
          code: string | null
          created_at: string
          device_id: string | null
          expires_at: string
          id: string
          number_failures: number
          offsite_customer_id: string
          status: string
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          closed_at?: string | null
          code?: string | null
          created_at?: string
          device_id?: string | null
          expires_at?: string
          id?: string
          number_failures?: number
          offsite_customer_id: string
          status?: string
          token_hash: string
        }
        Update: {
          closed_at?: string | null
          code?: string | null
          created_at?: string
          device_id?: string | null
          expires_at?: string
          id?: string
          number_failures?: number
          offsite_customer_id?: string
          status?: string
          token_hash?: string
        }
        Relationships: []
      }
      player_announcements: {
        Row: {
          active: boolean
          created_at: string
          created_by: string | null
          ended_at: string | null
          id: string
          message: string
          target_device_id: string | null
          target_user_id: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          created_by?: string | null
          ended_at?: string | null
          id?: string
          message: string
          target_device_id?: string | null
          target_user_id?: string | null
        }
        Update: {
          active?: boolean
          created_at?: string
          created_by?: string | null
          ended_at?: string | null
          id?: string
          message?: string
          target_device_id?: string | null
          target_user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "player_announcements_target_user_id_fkey"
            columns: ["target_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      player_backup_codes: {
        Row: {
          code: string
          created_at: string
          id: string
          offsite_customer_id: string | null
          owner_id: string | null
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          id?: string
          offsite_customer_id?: string | null
          owner_id?: string | null
          used_at?: string | null
        }
        Update: {
          code?: string
          created_at?: string
          id?: string
          offsite_customer_id?: string | null
          owner_id?: string | null
          used_at?: string | null
        }
        Relationships: []
      }
      player_buffer_events: {
        Row: {
          app_version: string | null
          blame: string | null
          cause: string | null
          content_id: string
          content_name: string
          created_at: string
          decoder: string | null
          device_id: string
          event_name: string | null
          id: string
          is_freeze: boolean
          kind: string
          occurred_at: string
          platform: string | null
          reconnected: boolean
          recovery_provider: string | null
          stall_ms: number
          stream_format: string | null
          swap_reason: string | null
          swapped_to: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          app_version?: string | null
          blame?: string | null
          cause?: string | null
          content_id?: string
          content_name?: string
          created_at?: string
          decoder?: string | null
          device_id: string
          event_name?: string | null
          id?: string
          is_freeze?: boolean
          kind?: string
          occurred_at?: string
          platform?: string | null
          reconnected?: boolean
          recovery_provider?: string | null
          stall_ms?: number
          stream_format?: string | null
          swap_reason?: string | null
          swapped_to?: string | null
          user_id?: string | null
        }
        Update: {
          app_version?: string | null
          blame?: string | null
          cause?: string | null
          content_id?: string
          content_name?: string
          created_at?: string
          decoder?: string | null
          device_id?: string
          event_name?: string | null
          id?: string
          is_freeze?: boolean
          kind?: string
          occurred_at?: string
          platform?: string | null
          reconnected?: boolean
          recovery_provider?: string | null
          stall_ms?: number
          stream_format?: string | null
          swap_reason?: string | null
          swapped_to?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      player_channel_formats: {
        Row: {
          content_id: string
          fmt: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          content_id: string
          fmt: string
          updated_at?: string
        }
        Update: {
          content_id?: string
          fmt?: string
          updated_at?: string
        }
        Relationships: []
      }
      player_channel_health: {
        Row: {
          channel_key: string
          channel_name: string
          last_checked_at: string | null
          last_ok_at: string | null
          last_problem_at: string | null
          problem: string | null
          problem_source: string | null
          reporters: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          channel_key: string
          channel_name: string
          last_checked_at?: string | null
          last_ok_at?: string | null
          last_problem_at?: string | null
          problem?: string | null
          problem_source?: string | null
          reporters?: number
          updated_at?: string
        }
        Update: {
          channel_key?: string
          channel_name?: string
          last_checked_at?: string | null
          last_ok_at?: string | null
          last_problem_at?: string | null
          problem?: string | null
          problem_source?: string | null
          reporters?: number
          updated_at?: string
        }
        Relationships: []
      }
      player_channel_subtitles: {
        Row: {
          channel_key: string
          channel_name: string
          checks: number
          checks_with_subs: number
          first_checked_at: string
          has_subtitles: boolean
          languages: string | null
          last_checked_at: string
        }
        ComputedFields: never
        Insert: {
          channel_key: string
          channel_name: string
          checks?: number
          checks_with_subs?: number
          first_checked_at?: string
          has_subtitles?: boolean
          languages?: string | null
          last_checked_at?: string
        }
        Update: {
          channel_key?: string
          channel_name?: string
          checks?: number
          checks_with_subs?: number
          first_checked_at?: string
          has_subtitles?: boolean
          languages?: string | null
          last_checked_at?: string
        }
        Relationships: []
      }
      player_connection_log: {
        Row: {
          app_version: string | null
          device_id: string
          geo_city: string | null
          geo_country: string | null
          geo_lat: number | null
          geo_lon: number | null
          geo_region: string | null
          id: string
          iptv_username: string | null
          last_ip: string | null
          last_seen_at: string
          platform: string | null
          preview: boolean
          started_at: string
          user_id: string | null
          vpn_provider: string | null
          vpn_status: string | null
          watching_category: string | null
          watching_kind: string | null
          watching_player: string | null
          watching_title: string | null
        }
        ComputedFields: never
        Insert: {
          app_version?: string | null
          device_id: string
          geo_city?: string | null
          geo_country?: string | null
          geo_lat?: number | null
          geo_lon?: number | null
          geo_region?: string | null
          id?: string
          iptv_username?: string | null
          last_ip?: string | null
          last_seen_at?: string
          platform?: string | null
          preview?: boolean
          started_at: string
          user_id?: string | null
          vpn_provider?: string | null
          vpn_status?: string | null
          watching_category?: string | null
          watching_kind?: string | null
          watching_player?: string | null
          watching_title?: string | null
        }
        Update: {
          app_version?: string | null
          device_id?: string
          geo_city?: string | null
          geo_country?: string | null
          geo_lat?: number | null
          geo_lon?: number | null
          geo_region?: string | null
          id?: string
          iptv_username?: string | null
          last_ip?: string | null
          last_seen_at?: string
          platform?: string | null
          preview?: boolean
          started_at?: string
          user_id?: string | null
          vpn_provider?: string | null
          vpn_status?: string | null
          watching_category?: string | null
          watching_kind?: string | null
          watching_player?: string | null
          watching_title?: string | null
        }
        Relationships: []
      }
      player_connection_reports: {
        Row: {
          active_connections: number
          app_version: string | null
          created_at: string
          device_id: string
          exceeded_since: string
          id: string
          ip: string | null
          iptv_username: string | null
          max_connections: number
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          active_connections: number
          app_version?: string | null
          created_at?: string
          device_id: string
          exceeded_since: string
          id?: string
          ip?: string | null
          iptv_username?: string | null
          max_connections: number
          user_id?: string | null
        }
        Update: {
          active_connections?: number
          app_version?: string | null
          created_at?: string
          device_id?: string
          exceeded_since?: string
          id?: string
          ip?: string | null
          iptv_username?: string | null
          max_connections?: number
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "player_connection_reports_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: false
            referencedRelation: "player_devices"
            referencedColumns: ["id"]
          },
        ]
      }
      player_connection_sessions: {
        Row: {
          channel_link_snapshot: Json | null
          device_id: string
          id: string
          kind: string | null
          last_seen_at: string
          login: string | null
          ping_last: number | null
          ping_max: number | null
          ping_min: number | null
          samples: number
          speed_last_kbps: number | null
          started_at: string
          title: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          channel_link_snapshot?: Json | null
          device_id: string
          id?: string
          kind?: string | null
          last_seen_at?: string
          login?: string | null
          ping_last?: number | null
          ping_max?: number | null
          ping_min?: number | null
          samples?: number
          speed_last_kbps?: number | null
          started_at: string
          title: string
          user_id?: string | null
        }
        Update: {
          channel_link_snapshot?: Json | null
          device_id?: string
          id?: string
          kind?: string | null
          last_seen_at?: string
          login?: string | null
          ping_last?: number | null
          ping_max?: number | null
          ping_min?: number | null
          samples?: number
          speed_last_kbps?: number | null
          started_at?: string
          title?: string
          user_id?: string | null
        }
        Relationships: []
      }
      player_customer_daily_stats: {
        Row: {
          bitrate_kbps: number | null
          category: string | null
          credential_id: string | null
          day: string
          device_id: string
          geo_city: string | null
          geo_country: string | null
          id: string
          kind: string
          last_ip: string | null
          last_watched_at: string
          login: string
          platform: string | null
          seconds: number
          speed_kbps_sum: number
          speed_latest_at: string | null
          speed_latest_kbps: number | null
          speed_max_kbps: number | null
          speed_min_kbps: number | null
          speed_samples: number
          title: string
          user_id: string
          vpn_status: string | null
        }
        ComputedFields: never
        Insert: {
          bitrate_kbps?: number | null
          category?: string | null
          credential_id?: string | null
          day: string
          device_id: string
          geo_city?: string | null
          geo_country?: string | null
          id?: string
          kind: string
          last_ip?: string | null
          last_watched_at: string
          login?: string
          platform?: string | null
          seconds?: number
          speed_kbps_sum?: number
          speed_latest_at?: string | null
          speed_latest_kbps?: number | null
          speed_max_kbps?: number | null
          speed_min_kbps?: number | null
          speed_samples?: number
          title: string
          user_id: string
          vpn_status?: string | null
        }
        Update: {
          bitrate_kbps?: number | null
          category?: string | null
          credential_id?: string | null
          day?: string
          device_id?: string
          geo_city?: string | null
          geo_country?: string | null
          id?: string
          kind?: string
          last_ip?: string | null
          last_watched_at?: string
          login?: string
          platform?: string | null
          seconds?: number
          speed_kbps_sum?: number
          speed_latest_at?: string | null
          speed_latest_kbps?: number | null
          speed_max_kbps?: number | null
          speed_min_kbps?: number | null
          speed_samples?: number
          title?: string
          user_id?: string
          vpn_status?: string | null
        }
        Relationships: []
      }
      player_desktop_install_pins: {
        Row: {
          created_at: string
          download_started_at: string | null
          expires_at: string
          id: string
          pin_hash: string
          platform: string
          user_id: string
          verified_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          download_started_at?: string | null
          expires_at: string
          id?: string
          pin_hash: string
          platform: string
          user_id: string
          verified_at?: string | null
        }
        Update: {
          created_at?: string
          download_started_at?: string | null
          expires_at?: string
          id?: string
          pin_hash?: string
          platform?: string
          user_id?: string
          verified_at?: string | null
        }
        Relationships: []
      }
      player_devices: {
        Row: {
          app_version: string | null
          channel_link_snapshot: Json | null
          claim_away: boolean
          claim_ip: string | null
          claim_mobile: boolean
          connected_since: string | null
          created_at: string
          credential_id: string | null
          geo_city: string | null
          geo_country: string | null
          geo_lat: number | null
          geo_lon: number | null
          geo_region: string | null
          home_country: string | null
          id: string
          iptv_username: string | null
          last_ip: string | null
          last_seen_at: string
          linked_at: string | null
          name: string
          net_down_kbps: number | null
          net_measured_at: string | null
          net_ping_ms: number | null
          net_up_kbps: number | null
          nickname: string | null
          offsite_customer_id: string | null
          pin_failures: number
          pin_lock_level: number
          pin_locked_until: string | null
          platform: string
          private_dns_used: string | null
          remote_unlock_at: string | null
          room_name: string | null
          stream_claimed_at: string | null
          stream_stop_at: string | null
          token_hash: string
          totp_passed_at: string | null
          unlock_failures: number
          unlock_lock_level: number
          unlock_locked_until: string | null
          user_id: string | null
          vpn_checked_at: string | null
          vpn_provider: string | null
          vpn_status: string | null
          watching_category: string | null
          watching_kind: string | null
          watching_player: string | null
          watching_preview: boolean
          watching_screens: number
          watching_since: string | null
          watching_title: string | null
        }
        ComputedFields: never
        Insert: {
          app_version?: string | null
          channel_link_snapshot?: Json | null
          claim_away?: boolean
          claim_ip?: string | null
          claim_mobile?: boolean
          connected_since?: string | null
          created_at?: string
          credential_id?: string | null
          geo_city?: string | null
          geo_country?: string | null
          geo_lat?: number | null
          geo_lon?: number | null
          geo_region?: string | null
          home_country?: string | null
          id?: string
          iptv_username?: string | null
          last_ip?: string | null
          last_seen_at?: string
          linked_at?: string | null
          name?: string
          net_down_kbps?: number | null
          net_measured_at?: string | null
          net_ping_ms?: number | null
          net_up_kbps?: number | null
          nickname?: string | null
          offsite_customer_id?: string | null
          pin_failures?: number
          pin_lock_level?: number
          pin_locked_until?: string | null
          platform?: string
          private_dns_used?: string | null
          remote_unlock_at?: string | null
          room_name?: string | null
          stream_claimed_at?: string | null
          stream_stop_at?: string | null
          token_hash: string
          totp_passed_at?: string | null
          unlock_failures?: number
          unlock_lock_level?: number
          unlock_locked_until?: string | null
          user_id?: string | null
          vpn_checked_at?: string | null
          vpn_provider?: string | null
          vpn_status?: string | null
          watching_category?: string | null
          watching_kind?: string | null
          watching_player?: string | null
          watching_preview?: boolean
          watching_screens?: number
          watching_since?: string | null
          watching_title?: string | null
        }
        Update: {
          app_version?: string | null
          channel_link_snapshot?: Json | null
          claim_away?: boolean
          claim_ip?: string | null
          claim_mobile?: boolean
          connected_since?: string | null
          created_at?: string
          credential_id?: string | null
          geo_city?: string | null
          geo_country?: string | null
          geo_lat?: number | null
          geo_lon?: number | null
          geo_region?: string | null
          home_country?: string | null
          id?: string
          iptv_username?: string | null
          last_ip?: string | null
          last_seen_at?: string
          linked_at?: string | null
          name?: string
          net_down_kbps?: number | null
          net_measured_at?: string | null
          net_ping_ms?: number | null
          net_up_kbps?: number | null
          nickname?: string | null
          offsite_customer_id?: string | null
          pin_failures?: number
          pin_lock_level?: number
          pin_locked_until?: string | null
          platform?: string
          private_dns_used?: string | null
          remote_unlock_at?: string | null
          room_name?: string | null
          stream_claimed_at?: string | null
          stream_stop_at?: string | null
          token_hash?: string
          totp_passed_at?: string | null
          unlock_failures?: number
          unlock_lock_level?: number
          unlock_locked_until?: string | null
          user_id?: string | null
          vpn_checked_at?: string | null
          vpn_provider?: string | null
          vpn_status?: string | null
          watching_category?: string | null
          watching_kind?: string | null
          watching_player?: string | null
          watching_preview?: boolean
          watching_screens?: number
          watching_since?: string | null
          watching_title?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "player_devices_offsite_customer_id_fkey"
            columns: ["offsite_customer_id"]
            isOneToOne: false
            referencedRelation: "player_offsite_customers"
            referencedColumns: ["id"]
          },
        ]
      }
      player_fault_notes: {
        Row: {
          app_version: string
          created_at: string
          device_id: string
          id: string
          note: string
        }
        ComputedFields: never
        Insert: {
          app_version?: string
          created_at?: string
          device_id: string
          id?: string
          note: string
        }
        Update: {
          app_version?: string
          created_at?: string
          device_id?: string
          id?: string
          note?: string
        }
        Relationships: []
      }
      player_favourites: {
        Row: {
          items: NonNullable<Json>
          owner_key: string
          scope_key: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          items?: NonNullable<Json>
          owner_key: string
          scope_key: string
          updated_at?: string
        }
        Update: {
          items?: NonNullable<Json>
          owner_key?: string
          scope_key?: string
          updated_at?: string
        }
        Relationships: []
      }
      player_feed_switches: {
        Row: {
          category: string | null
          content_id: string
          content_name: string
          created_at: string
          detail: string | null
          device_id: string
          id: string
          occurred_at: string
          stalled: boolean
          switch_type: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          content_id?: string
          content_name?: string
          created_at?: string
          detail?: string | null
          device_id: string
          id?: string
          occurred_at?: string
          stalled?: boolean
          switch_type: string
        }
        Update: {
          category?: string | null
          content_id?: string
          content_name?: string
          created_at?: string
          detail?: string | null
          device_id?: string
          id?: string
          occurred_at?: string
          stalled?: boolean
          switch_type?: string
        }
        Relationships: []
      }
      player_link_attempts: {
        Row: {
          created_at: string
          id: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: never
          user_id: string
        }
        Update: {
          created_at?: string
          id?: never
          user_id?: string
        }
        Relationships: []
      }
      player_link_codes: {
        Row: {
          code_hash: string
          created_at: string
          device_id: string
          expires_at: string
          used_at: string | null
        }
        ComputedFields: never
        Insert: {
          code_hash: string
          created_at?: string
          device_id: string
          expires_at: string
          used_at?: string | null
        }
        Update: {
          code_hash?: string
          created_at?: string
          device_id?: string
          expires_at?: string
          used_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "player_link_codes_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: false
            referencedRelation: "player_devices"
            referencedColumns: ["id"]
          },
        ]
      }
      player_login_approvals: {
        Row: {
          created_at: string
          credential_id: string | null
          decided_at: string | null
          decided_by: string | null
          device_id: string
          id: string
          offsite_customer_id: string | null
          owner_id: string | null
          status: string
          token_hash: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          credential_id?: string | null
          decided_at?: string | null
          decided_by?: string | null
          device_id: string
          id?: string
          offsite_customer_id?: string | null
          owner_id?: string | null
          status?: string
          token_hash?: string | null
        }
        Update: {
          created_at?: string
          credential_id?: string | null
          decided_at?: string | null
          decided_by?: string | null
          device_id?: string
          id?: string
          offsite_customer_id?: string | null
          owner_id?: string | null
          status?: string
          token_hash?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "player_login_approvals_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: false
            referencedRelation: "player_devices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "player_login_approvals_offsite_customer_id_fkey"
            columns: ["offsite_customer_id"]
            isOneToOne: false
            referencedRelation: "player_offsite_customers"
            referencedColumns: ["id"]
          },
        ]
      }
      player_login_homes: {
        Row: {
          blocked_away_until: string | null
          home_ip: string
          login: string
          mobile_device_id: string | null
          move_requested_at: string | null
          set_at: string
          set_by: string | null
        }
        ComputedFields: never
        Insert: {
          blocked_away_until?: string | null
          home_ip: string
          login: string
          mobile_device_id?: string | null
          move_requested_at?: string | null
          set_at?: string
          set_by?: string | null
        }
        Update: {
          blocked_away_until?: string | null
          home_ip?: string
          login?: string
          mobile_device_id?: string | null
          move_requested_at?: string | null
          set_at?: string
          set_by?: string | null
        }
        Relationships: []
      }
      player_major_announcements: {
        Row: {
          active: boolean
          body: string
          created_at: string
          created_by: string | null
          ended_at: string | null
          id: string
          image_path: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          body: string
          created_at?: string
          created_by?: string | null
          ended_at?: string | null
          id?: string
          image_path?: string | null
          title: string
        }
        Update: {
          active?: boolean
          body?: string
          created_at?: string
          created_by?: string | null
          ended_at?: string | null
          id?: string
          image_path?: string | null
          title?: string
        }
        Relationships: []
      }
      player_offsite_customers: {
        Row: {
          created_at: string
          created_by: string
          customer_name: string
          email: string
          expires_at: string | null
          id: string
          iptv_username: string
          manual_customer_id: string | null
          number: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          customer_name: string
          email: string
          expires_at?: string | null
          id?: string
          iptv_username: string
          manual_customer_id?: string | null
          number: number
        }
        Update: {
          created_at?: string
          created_by?: string
          customer_name?: string
          email?: string
          expires_at?: string | null
          id?: string
          iptv_username?: string
          manual_customer_id?: string | null
          number?: number
        }
        Relationships: []
      }
      player_pending_credentials: {
        Row: {
          created_at: string
          device_id: string
          held: boolean
          password: string
          username: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          device_id: string
          held?: boolean
          password: string
          username: string
        }
        Update: {
          created_at?: string
          device_id?: string
          held?: boolean
          password?: string
          username?: string
        }
        Relationships: [
          {
            foreignKeyName: "player_pending_credentials_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: true
            referencedRelation: "player_devices"
            referencedColumns: ["id"]
          },
        ]
      }
      player_pins: {
        Row: {
          id: string
          offsite_customer_id: string | null
          owner_id: string | null
          pin_hash: string
          salt: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          offsite_customer_id?: string | null
          owner_id?: string | null
          pin_hash: string
          salt: string
          updated_at?: string
        }
        Update: {
          id?: string
          offsite_customer_id?: string | null
          owner_id?: string | null
          pin_hash?: string
          salt?: string
          updated_at?: string
        }
        Relationships: []
      }
      player_rating_totals: {
        Row: {
          media_key: string
          star_sum: number
          vote_count: number
        }
        ComputedFields: never
        Insert: {
          media_key: string
          star_sum?: number
          vote_count?: number
        }
        Update: {
          media_key?: string
          star_sum?: number
          vote_count?: number
        }
        Relationships: []
      }
      player_ratings: {
        Row: {
          media_key: string
          stars: number
          updated_at: string
          voter_key: string
        }
        ComputedFields: never
        Insert: {
          media_key: string
          stars: number
          updated_at?: string
          voter_key: string
        }
        Update: {
          media_key?: string
          stars?: number
          updated_at?: string
          voter_key?: string
        }
        Relationships: []
      }
      player_security_events: {
        Row: {
          created_at: string
          decided_at: string | null
          decided_by: string | null
          detail: NonNullable<Json>
          device_id: string | null
          id: string
          kind: string
          login: string | null
          owner_id: string | null
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          detail?: NonNullable<Json>
          device_id?: string | null
          id?: string
          kind: string
          login?: string | null
          owner_id?: string | null
          status?: string
        }
        Update: {
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          detail?: NonNullable<Json>
          device_id?: string | null
          id?: string
          kind?: string
          login?: string | null
          owner_id?: string | null
          status?: string
        }
        Relationships: []
      }
      player_series_catalog_state: {
        Row: {
          baseline_at: string | null
          id: number
          refresh_error: string | null
          refresh_started_at: string
          refreshed_at: string | null
        }
        ComputedFields: never
        Insert: {
          baseline_at?: string | null
          id?: number
          refresh_error?: string | null
          refresh_started_at?: string
          refreshed_at?: string | null
        }
        Update: {
          baseline_at?: string | null
          id?: number
          refresh_error?: string | null
          refresh_started_at?: string
          refreshed_at?: string | null
        }
        Relationships: []
      }
      player_series_first_seen: {
        Row: {
          created_at: string
          first_seen_at: string | null
          series_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          first_seen_at?: string | null
          series_id: string
        }
        Update: {
          created_at?: string
          first_seen_at?: string | null
          series_id?: string
        }
        Relationships: []
      }
      player_settings: {
        Row: {
          channel_aliases: NonNullable<Json>
          checkin_slowdown: number
          dns: string
          id: number
          maintenance_enabled: boolean
          maintenance_message: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          channel_aliases?: NonNullable<Json>
          checkin_slowdown?: number
          dns?: string
          id?: number
          maintenance_enabled?: boolean
          maintenance_message?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          channel_aliases?: NonNullable<Json>
          checkin_slowdown?: number
          dns?: string
          id?: number
          maintenance_enabled?: boolean
          maintenance_message?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      player_signin_chats: {
        Row: {
          closed_at: string | null
          code: string | null
          code_expires_at: string | null
          created_at: string
          device_id: string
          expires_at: string
          failures: number
          id: string
          offsite_customer_id: string | null
          status: string
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          closed_at?: string | null
          code?: string | null
          code_expires_at?: string | null
          created_at?: string
          device_id: string
          expires_at?: string
          failures?: number
          id?: string
          offsite_customer_id?: string | null
          status?: string
          token_hash: string
        }
        Update: {
          closed_at?: string | null
          code?: string | null
          code_expires_at?: string | null
          created_at?: string
          device_id?: string
          expires_at?: string
          failures?: number
          id?: string
          offsite_customer_id?: string | null
          status?: string
          token_hash?: string
        }
        Relationships: []
      }
      player_signin_codes: {
        Row: {
          code_hash: string
          created_at: string
          expires_at: string
          id: string
          owner_id: string
          password: string
          used_at: string | null
          username: string
        }
        ComputedFields: never
        Insert: {
          code_hash: string
          created_at?: string
          expires_at: string
          id?: string
          owner_id: string
          password: string
          used_at?: string | null
          username: string
        }
        Update: {
          code_hash?: string
          created_at?: string
          expires_at?: string
          id?: string
          owner_id?: string
          password?: string
          used_at?: string | null
          username?: string
        }
        Relationships: []
      }
      player_themes: {
        Row: {
          accent: string
          created_at: string
          enabled: boolean
          grp: string
          id: string
          image_path: string
          name: string
          sort: number
        }
        ComputedFields: never
        Insert: {
          accent?: string
          created_at?: string
          enabled?: boolean
          grp?: string
          id: string
          image_path: string
          name: string
          sort?: number
        }
        Update: {
          accent?: string
          created_at?: string
          enabled?: boolean
          grp?: string
          id?: string
          image_path?: string
          name?: string
          sort?: number
        }
        Relationships: []
      }
      player_totp: {
        Row: {
          enabled: boolean
          id: string
          offsite_customer_id: string | null
          owner_id: string | null
          pending_secret: string | null
          secret: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          enabled?: boolean
          id?: string
          offsite_customer_id?: string | null
          owner_id?: string | null
          pending_secret?: string | null
          secret?: string | null
          updated_at?: string
        }
        Update: {
          enabled?: boolean
          id?: string
          offsite_customer_id?: string | null
          owner_id?: string | null
          pending_secret?: string | null
          secret?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      player_vpn_configs: {
        Row: {
          cred_cipher: string
          device_id: string
          enabled: boolean
          provider_id: string
          reselect_at: string | null
          server: string | null
          status: string
          status_detail: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          cred_cipher: string
          device_id: string
          enabled?: boolean
          provider_id: string
          reselect_at?: string | null
          server?: string | null
          status?: string
          status_detail?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          cred_cipher?: string
          device_id?: string
          enabled?: boolean
          provider_id?: string
          reselect_at?: string | null
          server?: string | null
          status?: string
          status_detail?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "player_vpn_configs_provider_id_fkey"
            columns: ["provider_id"]
            isOneToOne: false
            referencedRelation: "vpn_providers"
            referencedColumns: ["id"]
          },
        ]
      }
      player_watch_activity: {
        Row: {
          category: string | null
          device_id: string
          id: string
          kind: string
          last_watched_at: string
          platform: string | null
          seconds: number
          started_at: string
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          device_id: string
          id?: string
          kind: string
          last_watched_at: string
          platform?: string | null
          seconds?: number
          started_at: string
          title: string
          user_id: string
        }
        Update: {
          category?: string | null
          device_id?: string
          id?: string
          kind?: string
          last_watched_at?: string
          platform?: string | null
          seconds?: number
          started_at?: string
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      player_watch_daily: {
        Row: {
          day: string
          device_id: string
          kind: string
          seconds: number
        }
        ComputedFields: never
        Insert: {
          day: string
          device_id: string
          kind: string
          seconds?: number
        }
        Update: {
          day?: string
          device_id?: string
          kind?: string
          seconds?: number
        }
        Relationships: []
      }
      player_watch_progress: {
        Row: {
          duration_ms: number
          item_key: string
          owner_key: string
          position_ms: number
          scope_key: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          duration_ms?: number
          item_key: string
          owner_key: string
          position_ms?: number
          scope_key: string
          updated_at?: string
        }
        Update: {
          duration_ms?: number
          item_key?: string
          owner_key?: string
          position_ms?: number
          scope_key?: string
          updated_at?: string
        }
        Relationships: []
      }
      player_watch_requests: {
        Row: {
          created_at: string
          delivered_at: string | null
          device_id: string
          id: string
          item_id: string | null
          kind: string
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          delivered_at?: string | null
          device_id: string
          id?: string
          item_id?: string | null
          kind: string
          title: string
          user_id: string
        }
        Update: {
          created_at?: string
          delivered_at?: string | null
          device_id?: string
          id?: string
          item_id?: string | null
          kind?: string
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "player_watch_requests_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: false
            referencedRelation: "player_devices"
            referencedColumns: ["id"]
          },
        ]
      }
      prediction_winners: {
        Row: {
          competition: string
          confirmed_at: string | null
          created_at: string
          id: string
          is_guest: boolean
          notified_at: string | null
          place: number
          user_id: string
          voucher_sent_at: string | null
          voucher_sent_by: string | null
        }
        ComputedFields: never
        Insert: {
          competition: string
          confirmed_at?: string | null
          created_at?: string
          id?: string
          is_guest?: boolean
          notified_at?: string | null
          place: number
          user_id: string
          voucher_sent_at?: string | null
          voucher_sent_by?: string | null
        }
        Update: {
          competition?: string
          confirmed_at?: string | null
          created_at?: string
          id?: string
          is_guest?: boolean
          notified_at?: string | null
          place?: number
          user_id?: string
          voucher_sent_at?: string | null
          voucher_sent_by?: string | null
        }
        Relationships: []
      }
      product_categories: {
        Row: {
          created_at: string
          id: string
          name: string
          slug: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          slug: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          slug?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      product_costs: {
        Row: {
          cost_cents: number
          product_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          cost_cents?: number
          product_id: string
          updated_at?: string
        }
        Update: {
          cost_cents?: number
          product_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_costs_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: true
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_ratings: {
        Row: {
          created_at: string
          product_id: string
          rating: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          product_id: string
          rating: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          product_id?: string
          rating?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "product_ratings_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          category: string | null
          created_at: string
          description: string | null
          id: string
          image_url: string | null
          is_active: boolean
          is_recommended: boolean
          name: string
          price_cents: number
          sort_order: number
          stock: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          is_recommended?: boolean
          name: string
          price_cents?: number
          sort_order?: number
          stock?: number | null
          updated_at?: string
        }
        Update: {
          category?: string | null
          created_at?: string
          description?: string | null
          id?: string
          image_url?: string | null
          is_active?: boolean
          is_recommended?: boolean
          name?: string
          price_cents?: number
          sort_order?: number
          stock?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      profile_roles: {
        Row: {
          created_at: string
          credential_id: string
          role: Database["public"]["Enums"]["app_role"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          credential_id: string
          role: Database["public"]["Enums"]["app_role"]
        }
        Update: {
          created_at?: string
          credential_id?: string
          role?: Database["public"]["Enums"]["app_role"]
        }
        Relationships: []
      }
      profile_session_access: {
        Row: {
          credential_id: string
          password_failures: number
          password_window_at: string
          restricted: boolean
          session_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          credential_id: string
          password_failures?: number
          password_window_at?: string
          restricted?: boolean
          session_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          credential_id?: string
          password_failures?: number
          password_window_at?: string
          restricted?: boolean
          session_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          bio: string | null
          created_at: string
          custom_status: string | null
          display_name: string | null
          equipped_nameplate_id: string | null
          id: string
          inbox_privacy: string
          is_private: boolean
          last_seen_at: string | null
          new_content_baseline_at: string | null
          player_rules_exempt: boolean
          preferred_theme: string | null
          sports_blogs_baseline_at: string | null
          staff_gender: string
          staff_gender_confirmed_at: string | null
          timezone: string | null
          updated_at: string
          username: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          custom_status?: string | null
          display_name?: string | null
          equipped_nameplate_id?: string | null
          id: string
          inbox_privacy?: string
          is_private?: boolean
          last_seen_at?: string | null
          new_content_baseline_at?: string | null
          player_rules_exempt?: boolean
          preferred_theme?: string | null
          sports_blogs_baseline_at?: string | null
          staff_gender?: string
          staff_gender_confirmed_at?: string | null
          timezone?: string | null
          updated_at?: string
          username?: string | null
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          custom_status?: string | null
          display_name?: string | null
          equipped_nameplate_id?: string | null
          id?: string
          inbox_privacy?: string
          is_private?: boolean
          last_seen_at?: string | null
          new_content_baseline_at?: string | null
          player_rules_exempt?: boolean
          preferred_theme?: string | null
          sports_blogs_baseline_at?: string | null
          staff_gender?: string
          staff_gender_confirmed_at?: string | null
          timezone?: string | null
          updated_at?: string
          username?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_equipped_nameplate_id_fkey"
            columns: ["equipped_nameplate_id"]
            isOneToOne: false
            referencedRelation: "nameplates"
            referencedColumns: ["id"]
          },
        ]
      }
      provider_panel_settings: {
        Row: {
          id: boolean
          updated_at: string
          updated_by: string | null
          url_enc: string
        }
        ComputedFields: never
        Insert: {
          id?: boolean
          updated_at?: string
          updated_by?: string | null
          url_enc: string
        }
        Update: {
          id?: boolean
          updated_at?: string
          updated_by?: string | null
          url_enc?: string
        }
        Relationships: []
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          last_seen_at: string
          p256dh: string
          user_agent: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          last_seen_at?: string
          p256dh: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          last_seen_at?: string
          p256dh?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: []
      }
      qd_dns_codes: {
        Row: {
          code: string
          created_at: string
          created_by: string | null
          id: string
          label: string
          notes: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          code: string
          created_at?: string
          created_by?: string | null
          id?: string
          label: string
          notes?: string | null
          updated_at?: string
        }
        Update: {
          code?: string
          created_at?: string
          created_by?: string | null
          id?: string
          label?: string
          notes?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      referral_bonus_acknowledgements: {
        Row: {
          customer_id: string
          recorded_at: string
          referrer_name: string
        }
        ComputedFields: never
        Insert: {
          customer_id: string
          recorded_at?: string
          referrer_name: string
        }
        Update: {
          customer_id?: string
          recorded_at?: string
          referrer_name?: string
        }
        Relationships: []
      }
      referral_credit_ledger: {
        Row: {
          amount_pence: number
          created_at: string
          created_by: string | null
          id: string
          kind: string
          order_id: string | null
          package_name: string | null
          reason: string | null
          referred_name: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount_pence: number
          created_at?: string
          created_by?: string | null
          id?: string
          kind: string
          order_id?: string | null
          package_name?: string | null
          reason?: string | null
          referred_name?: string | null
          user_id: string
        }
        Update: {
          amount_pence?: number
          created_at?: string
          created_by?: string | null
          id?: string
          kind?: string
          order_id?: string | null
          package_name?: string | null
          reason?: string | null
          referred_name?: string | null
          user_id?: string
        }
        Relationships: []
      }
      referral_month_rewards: {
        Row: {
          awarded_at: string
          awarded_by: string
          credential_id: string
          new_expiry_at: string
          order_id: string
          previous_expiry_at: string | null
          referrer_user_id: string
        }
        ComputedFields: never
        Insert: {
          awarded_at?: string
          awarded_by: string
          credential_id: string
          new_expiry_at: string
          order_id: string
          previous_expiry_at?: string | null
          referrer_user_id: string
        }
        Update: {
          awarded_at?: string
          awarded_by?: string
          credential_id?: string
          new_expiry_at?: string
          order_id?: string
          previous_expiry_at?: string | null
          referrer_user_id?: string
        }
        Relationships: []
      }
      remote_signout_log: {
        Row: {
          actor_id: string
          created_at: string
          id: string
          sessions_revoked: number
          target_id: string
        }
        ComputedFields: never
        Insert: {
          actor_id: string
          created_at?: string
          id?: string
          sessions_revoked?: number
          target_id: string
        }
        Update: {
          actor_id?: string
          created_at?: string
          id?: string
          sessions_revoked?: number
          target_id?: string
        }
        Relationships: []
      }
      role_definitions: {
        Row: {
          created_at: string
          is_active: boolean
          is_system: boolean
          label: string
          name: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          is_active?: boolean
          is_system?: boolean
          label: string
          name: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          is_active?: boolean
          is_system?: boolean
          label?: string
          name?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      scheduled_alert_log: {
        Row: {
          alert_key: string
          sent_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          alert_key: string
          sent_at?: string
          user_id: string
        }
        Update: {
          alert_key?: string
          sent_at?: string
          user_id?: string
        }
        Relationships: []
      }
      screen_lock_reset_requests: {
        Row: {
          created_at: string
          handled_at: string | null
          handled_by: string | null
          id: string
          requested_at: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          handled_at?: string | null
          handled_by?: string | null
          id?: string
          requested_at?: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          handled_at?: string | null
          handled_by?: string | null
          id?: string
          requested_at?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      screen_lock_settings: {
        Row: {
          code_hash: string | null
          created_at: string
          enabled: boolean
          must_change: boolean
          timeout_minutes: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          code_hash?: string | null
          created_at?: string
          enabled?: boolean
          must_change?: boolean
          timeout_minutes?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          code_hash?: string | null
          created_at?: string
          enabled?: boolean
          must_change?: boolean
          timeout_minutes?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      sensitive_gate_sessions: {
        Row: {
          gate: string
          session_id: string
          unlocked_until: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          gate: string
          session_id: string
          unlocked_until: string
          user_id: string
        }
        Update: {
          gate?: string
          session_id?: string
          unlocked_until?: string
          user_id?: string
        }
        Relationships: []
      }
      shift_bookings: {
        Row: {
          action: string
          created_at: string
          end_time: string
          id: string
          required_role: string | null
          shift_date: string
          slot_id: string | null
          slot_type: string | null
          start_time: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          action?: string
          created_at?: string
          end_time: string
          id?: string
          required_role?: string | null
          shift_date: string
          slot_id?: string | null
          slot_type?: string | null
          start_time: string
          user_id: string
        }
        Update: {
          action?: string
          created_at?: string
          end_time?: string
          id?: string
          required_role?: string | null
          shift_date?: string
          slot_id?: string | null
          slot_type?: string | null
          start_time?: string
          user_id?: string
        }
        Relationships: []
      }
      shift_slots: {
        Row: {
          assigned_to: string | null
          created_at: string
          created_by: string | null
          end_time: string
          id: string
          notes: string | null
          required_role: Database["public"]["Enums"]["app_role"] | null
          shift_date: string
          slot_type: Database["public"]["Enums"]["slot_type"]
          start_time: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assigned_to?: string | null
          created_at?: string
          created_by?: string | null
          end_time: string
          id?: string
          notes?: string | null
          required_role?: Database["public"]["Enums"]["app_role"] | null
          shift_date: string
          slot_type?: Database["public"]["Enums"]["slot_type"]
          start_time: string
          updated_at?: string
        }
        Update: {
          assigned_to?: string | null
          created_at?: string
          created_by?: string | null
          end_time?: string
          id?: string
          notes?: string | null
          required_role?: Database["public"]["Enums"]["app_role"] | null
          shift_date?: string
          slot_type?: Database["public"]["Enums"]["slot_type"]
          start_time?: string
          updated_at?: string
        }
        Relationships: []
      }
      shift_swap_requests: {
        Row: {
          created_at: string
          id: string
          message: string | null
          requester_id: string
          reviewed_at: string | null
          reviewed_by: string | null
          slot_id: string
          status: Database["public"]["Enums"]["request_status"]
          target_user_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          message?: string | null
          requester_id: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          slot_id: string
          status?: Database["public"]["Enums"]["request_status"]
          target_user_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          message?: string | null
          requester_id?: string
          reviewed_at?: string | null
          reviewed_by?: string | null
          slot_id?: string
          status?: Database["public"]["Enums"]["request_status"]
          target_user_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      shifts: {
        Row: {
          clock_in: string
          clock_out: string | null
          cover_reason: string | null
          cover_request_id: string | null
          created_at: string
          early_finish_approved_by: string | null
          early_finish_at: string | null
          early_finish_reason: string | null
          end_prompt_asked_at: string | null
          end_prompt_signed_out_at: string | null
          id: string
          still_working_ack_at: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          clock_in?: string
          clock_out?: string | null
          cover_reason?: string | null
          cover_request_id?: string | null
          created_at?: string
          early_finish_approved_by?: string | null
          early_finish_at?: string | null
          early_finish_reason?: string | null
          end_prompt_asked_at?: string | null
          end_prompt_signed_out_at?: string | null
          id?: string
          still_working_ack_at?: string | null
          user_id: string
        }
        Update: {
          clock_in?: string
          clock_out?: string | null
          cover_reason?: string | null
          cover_request_id?: string | null
          created_at?: string
          early_finish_approved_by?: string | null
          early_finish_at?: string | null
          early_finish_reason?: string | null
          end_prompt_asked_at?: string | null
          end_prompt_signed_out_at?: string | null
          id?: string
          still_working_ack_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      shop_policies: {
        Row: {
          body: string
          key: string
          title: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          body?: string
          key: string
          title: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          body?: string
          key?: string
          title?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      signup_info: {
        Row: {
          city: string | null
          connection: string | null
          country: string | null
          created_at: string
          device_fingerprint: string | null
          device_memory: string | null
          extra: Json | null
          geo_accuracy_m: number | null
          geo_latitude: number | null
          geo_longitude: number | null
          geo_permission: string | null
          hw_concurrency: string | null
          ip: string | null
          is_proxy: boolean | null
          is_vpn: boolean | null
          isp: string | null
          language: string | null
          languages: string | null
          platform: string | null
          referrer: string | null
          region: string | null
          screen: string | null
          signed_up_via_vpn: boolean | null
          timezone: string | null
          url: string | null
          user_agent: string | null
          user_id: string
          vendor: string | null
          viewport: string | null
          vpn_provider: string | null
          vpn_raw: Json | null
        }
        ComputedFields: never
        Insert: {
          city?: string | null
          connection?: string | null
          country?: string | null
          created_at?: string
          device_fingerprint?: string | null
          device_memory?: string | null
          extra?: Json | null
          geo_accuracy_m?: number | null
          geo_latitude?: number | null
          geo_longitude?: number | null
          geo_permission?: string | null
          hw_concurrency?: string | null
          ip?: string | null
          is_proxy?: boolean | null
          is_vpn?: boolean | null
          isp?: string | null
          language?: string | null
          languages?: string | null
          platform?: string | null
          referrer?: string | null
          region?: string | null
          screen?: string | null
          signed_up_via_vpn?: boolean | null
          timezone?: string | null
          url?: string | null
          user_agent?: string | null
          user_id: string
          vendor?: string | null
          viewport?: string | null
          vpn_provider?: string | null
          vpn_raw?: Json | null
        }
        Update: {
          city?: string | null
          connection?: string | null
          country?: string | null
          created_at?: string
          device_fingerprint?: string | null
          device_memory?: string | null
          extra?: Json | null
          geo_accuracy_m?: number | null
          geo_latitude?: number | null
          geo_longitude?: number | null
          geo_permission?: string | null
          hw_concurrency?: string | null
          ip?: string | null
          is_proxy?: boolean | null
          is_vpn?: boolean | null
          isp?: string | null
          language?: string | null
          languages?: string | null
          platform?: string | null
          referrer?: string | null
          region?: string | null
          screen?: string | null
          signed_up_via_vpn?: boolean | null
          timezone?: string | null
          url?: string | null
          user_agent?: string | null
          user_id?: string
          vendor?: string | null
          viewport?: string | null
          vpn_provider?: string | null
          vpn_raw?: Json | null
        }
        Relationships: []
      }
      sport_cover_cache: {
        Row: {
          category_id: string
          created_at: string
          id: string
          image_url: string
          subcategory: string
        }
        ComputedFields: never
        Insert: {
          category_id: string
          created_at?: string
          id?: string
          image_url: string
          subcategory?: string
        }
        Update: {
          category_id?: string
          created_at?: string
          id?: string
          image_url?: string
          subcategory?: string
        }
        Relationships: [
          {
            foreignKeyName: "sport_cover_cache_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "sports_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      sports_blog_reads: {
        Row: {
          blog_id: string
          read_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          blog_id: string
          read_at?: string
          user_id: string
        }
        Update: {
          blog_id?: string
          read_at?: string
          user_id?: string
        }
        Relationships: []
      }
      sports_blogs: {
        Row: {
          archived_body: string | null
          archived_excerpt: string | null
          auto_clear_at: string | null
          badge: string | null
          body: string | null
          category_id: string
          channel_links: NonNullable<Json>
          created_at: string
          created_by: string | null
          excerpt: string | null
          fixture_cards: NonNullable<Json>
          id: string
          image_url: string | null
          not_guaranteed: boolean
          published: boolean
          refresh_notice: string | null
          sort_order: number
          subcategory: string | null
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          archived_body?: string | null
          archived_excerpt?: string | null
          auto_clear_at?: string | null
          badge?: string | null
          body?: string | null
          category_id: string
          channel_links?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          excerpt?: string | null
          fixture_cards?: NonNullable<Json>
          id?: string
          image_url?: string | null
          not_guaranteed?: boolean
          published?: boolean
          refresh_notice?: string | null
          sort_order?: number
          subcategory?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          archived_body?: string | null
          archived_excerpt?: string | null
          auto_clear_at?: string | null
          badge?: string | null
          body?: string | null
          category_id?: string
          channel_links?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          excerpt?: string | null
          fixture_cards?: NonNullable<Json>
          id?: string
          image_url?: string | null
          not_guaranteed?: boolean
          published?: boolean
          refresh_notice?: string | null
          sort_order?: number
          subcategory?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "sports_blogs_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "sports_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      sports_categories: {
        Row: {
          created_at: string
          id: string
          name: string
          parent_id: string | null
          slug: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          parent_id?: string | null
          slug: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          parent_id?: string | null
          slug?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "sports_categories_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "sports_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      sports_fixture_postponements: {
        Row: {
          blog_id: string
          created_at: string
          fixture_path: string
          fixture_title: string
          postponed_by: string
        }
        ComputedFields: never
        Insert: {
          blog_id: string
          created_at?: string
          fixture_path: string
          fixture_title: string
          postponed_by: string
        }
        Update: {
          blog_id?: string
          created_at?: string
          fixture_path?: string
          fixture_title?: string
          postponed_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "sports_fixture_postponements_blog_id_fkey"
            columns: ["blog_id"]
            isOneToOne: false
            referencedRelation: "sports_blogs"
            referencedColumns: ["id"]
          },
        ]
      }
      sports_subcategories: {
        Row: {
          category_id: string
          created_at: string
          id: string
          is_default: boolean
          name: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          category_id: string
          created_at?: string
          id?: string
          is_default?: boolean
          name: string
          sort_order?: number
        }
        Update: {
          category_id?: string
          created_at?: string
          id?: string
          is_default?: boolean
          name?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "sports_subcategories_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "sports_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_job_application_messages: {
        Row: {
          application_id: string
          body: string
          created_at: string
          id: string
          sender: string
        }
        ComputedFields: never
        Insert: {
          application_id: string
          body: string
          created_at?: string
          id?: string
          sender: string
        }
        Update: {
          application_id?: string
          body?: string
          created_at?: string
          id?: string
          sender?: string
        }
        Relationships: [
          {
            foreignKeyName: "staff_job_application_messages_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "staff_job_applications"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_job_applications: {
        Row: {
          access_token: string
          admin_notes: string
          availability: string
          consent: boolean
          created_at: string
          email: string
          experience: string
          full_name: string
          id: string
          motivation: string
          password_hash: string | null
          phone: string
          status: string
          vacancy_id: string
        }
        ComputedFields: never
        Insert: {
          access_token?: string
          admin_notes?: string
          availability: string
          consent: boolean
          created_at?: string
          email: string
          experience: string
          full_name: string
          id?: string
          motivation: string
          password_hash?: string | null
          phone?: string
          status?: string
          vacancy_id: string
        }
        Update: {
          access_token?: string
          admin_notes?: string
          availability?: string
          consent?: boolean
          created_at?: string
          email?: string
          experience?: string
          full_name?: string
          id?: string
          motivation?: string
          password_hash?: string | null
          phone?: string
          status?: string
          vacancy_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "staff_job_applications_vacancy_id_fkey"
            columns: ["vacancy_id"]
            isOneToOne: false
            referencedRelation: "staff_job_vacancies"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_job_vacancies: {
        Row: {
          closing_date: string | null
          created_at: string
          description: string
          employment_type: string
          hours: string | null
          id: string
          location: string
          positions_available: number
          positions_filled: number
          published: boolean
          requirements: string
          title: string
          zone: string
        }
        ComputedFields: never
        Insert: {
          closing_date?: string | null
          created_at?: string
          description: string
          employment_type?: string
          hours?: string | null
          id?: string
          location?: string
          positions_available?: number
          positions_filled?: number
          published?: boolean
          requirements?: string
          title: string
          zone: string
        }
        Update: {
          closing_date?: string | null
          created_at?: string
          description?: string
          employment_type?: string
          hours?: string | null
          id?: string
          location?: string
          positions_available?: number
          positions_filled?: number
          published?: boolean
          requirements?: string
          title?: string
          zone?: string
        }
        Relationships: []
      }
      staff_notification_reads: {
        Row: {
          notification_id: string
          read_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          notification_id: string
          read_at?: string
          user_id: string
        }
        Update: {
          notification_id?: string
          read_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "staff_notification_reads_notification_id_fkey"
            columns: ["notification_id"]
            isOneToOne: false
            referencedRelation: "staff_notifications"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_notifications: {
        Row: {
          body: string | null
          created_at: string
          entity_id: string | null
          id: string
          kind: string
          link_path: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          entity_id?: string | null
          id?: string
          kind: string
          link_path?: string | null
          title: string
        }
        Update: {
          body?: string | null
          created_at?: string
          entity_id?: string | null
          id?: string
          kind?: string
          link_path?: string | null
          title?: string
        }
        Relationships: []
      }
      staff_pin_reset_requests: {
        Row: {
          id: string
          reason: string | null
          requested_at: string
          resolved_at: string | null
          resolved_by: string | null
          status: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          reason?: string | null
          requested_at?: string
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
          user_id: string
        }
        Update: {
          id?: string
          reason?: string | null
          requested_at?: string
          resolved_at?: string | null
          resolved_by?: string | null
          status?: string
          user_id?: string
        }
        Relationships: []
      }
      staff_quick_replies: {
        Row: {
          body: string
          code: string
          created_at: string
          id: string
          scope: string
          shared: boolean
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body: string
          code: string
          created_at?: string
          id?: string
          scope?: string
          shared?: boolean
          updated_at?: string
          user_id: string
        }
        Update: {
          body?: string
          code?: string
          created_at?: string
          id?: string
          scope?: string
          shared?: boolean
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      staff_records: {
        Row: {
          avatar_url: string | null
          bio: string | null
          created_at: string
          display_name: string | null
          equipped_nameplate_id: string | null
          join_date: string | null
          leave_date: string | null
          roles: string[]
          updated_at: string
          user_id: string
          username: string | null
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          display_name?: string | null
          equipped_nameplate_id?: string | null
          join_date?: string | null
          leave_date?: string | null
          roles?: string[]
          updated_at?: string
          user_id: string
          username?: string | null
        }
        Update: {
          avatar_url?: string | null
          bio?: string | null
          created_at?: string
          display_name?: string | null
          equipped_nameplate_id?: string | null
          join_date?: string | null
          leave_date?: string | null
          roles?: string[]
          updated_at?: string
          user_id?: string
          username?: string | null
        }
        Relationships: []
      }
      status_incident_updates: {
        Row: {
          attachments: NonNullable<Json>
          created_at: string
          created_by: string | null
          id: string
          incident_id: string
          message: string
          status: Database["public"]["Enums"]["incident_status"]
        }
        ComputedFields: never
        Insert: {
          attachments?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          id?: string
          incident_id: string
          message: string
          status: Database["public"]["Enums"]["incident_status"]
        }
        Update: {
          attachments?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          id?: string
          incident_id?: string
          message?: string
          status?: Database["public"]["Enums"]["incident_status"]
        }
        Relationships: [
          {
            foreignKeyName: "status_incident_updates_incident_id_fkey"
            columns: ["incident_id"]
            isOneToOne: false
            referencedRelation: "status_incidents"
            referencedColumns: ["id"]
          },
        ]
      }
      status_incidents: {
        Row: {
          attachments: NonNullable<Json>
          created_at: string
          created_by: string | null
          description: string | null
          id: string
          resolved_at: string | null
          status: Database["public"]["Enums"]["incident_status"]
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attachments?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          resolved_at?: string | null
          status?: Database["public"]["Enums"]["incident_status"]
          title: string
          updated_at?: string
        }
        Update: {
          attachments?: NonNullable<Json>
          created_at?: string
          created_by?: string | null
          description?: string | null
          id?: string
          resolved_at?: string | null
          status?: Database["public"]["Enums"]["incident_status"]
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      status_maintenance: {
        Row: {
          activated_at: string | null
          created_at: string
          created_by: string | null
          details: string | null
          id: string
          incident_id: string | null
          starts_at: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          activated_at?: string | null
          created_at?: string
          created_by?: string | null
          details?: string | null
          id?: string
          incident_id?: string | null
          starts_at: string
          title: string
          updated_at?: string
        }
        Update: {
          activated_at?: string | null
          created_at?: string
          created_by?: string | null
          details?: string | null
          id?: string
          incident_id?: string | null
          starts_at?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "status_maintenance_incident_id_fkey"
            columns: ["incident_id"]
            isOneToOne: false
            referencedRelation: "status_incidents"
            referencedColumns: ["id"]
          },
        ]
      }
      streaming_device_prices: {
        Row: {
          availability: string | null
          currency: string
          device_id: string
          price_cents: number | null
          scraped_at: string
          shop_name: string | null
          source_url: string | null
          stock_checked_at: string | null
        }
        ComputedFields: never
        Insert: {
          availability?: string | null
          currency?: string
          device_id: string
          price_cents?: number | null
          scraped_at?: string
          shop_name?: string | null
          source_url?: string | null
          stock_checked_at?: string | null
        }
        Update: {
          availability?: string | null
          currency?: string
          device_id?: string
          price_cents?: number | null
          scraped_at?: string
          shop_name?: string | null
          source_url?: string | null
          stock_checked_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "streaming_device_prices_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: true
            referencedRelation: "streaming_devices"
            referencedColumns: ["id"]
          },
        ]
      }
      streaming_device_ratings: {
        Row: {
          created_at: string
          device_id: string
          rating: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          device_id: string
          rating: number
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          device_id?: string
          rating?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "streaming_device_ratings_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: false
            referencedRelation: "streaming_devices"
            referencedColumns: ["id"]
          },
        ]
      }
      streaming_devices: {
        Row: {
          amazon_url: string
          brand: string | null
          created_at: string
          id: string
          image_url: string | null
          is_active: boolean
          name: string
          price_compare_url: string | null
          price_range_currency: string
          price_range_high_cents: number | null
          price_range_low_cents: number | null
          price_watch_url: string | null
          sideload_notes: string | null
          sort_order: number
          specs: NonNullable<Json>
          summary: string | null
          tier: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          amazon_url: string
          brand?: string | null
          created_at?: string
          id?: string
          image_url?: string | null
          is_active?: boolean
          name: string
          price_compare_url?: string | null
          price_range_currency?: string
          price_range_high_cents?: number | null
          price_range_low_cents?: number | null
          price_watch_url?: string | null
          sideload_notes?: string | null
          sort_order?: number
          specs?: NonNullable<Json>
          summary?: string | null
          tier: string
          updated_at?: string
        }
        Update: {
          amazon_url?: string
          brand?: string | null
          created_at?: string
          id?: string
          image_url?: string | null
          is_active?: boolean
          name?: string
          price_compare_url?: string | null
          price_range_currency?: string
          price_range_high_cents?: number | null
          price_range_low_cents?: number | null
          price_watch_url?: string | null
          sideload_notes?: string | null
          sort_order?: number
          specs?: NonNullable<Json>
          summary?: string | null
          tier?: string
          updated_at?: string
        }
        Relationships: []
      }
      subscription_expiry_reminders: {
        Row: {
          credential_id: string
          expiry_at: string
          id: string
          kind: string
          recipient_email: string
          sent_at: string
        }
        ComputedFields: never
        Insert: {
          credential_id: string
          expiry_at: string
          id?: string
          kind: string
          recipient_email: string
          sent_at?: string
        }
        Update: {
          credential_id?: string
          expiry_at?: string
          id?: string
          kind?: string
          recipient_email?: string
          sent_at?: string
        }
        Relationships: []
      }
      suppressed_emails: {
        Row: {
          created_at: string
          email: string
          id: string
          metadata: Json | null
          reason: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          id?: string
          metadata?: Json | null
          reason: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          metadata?: Json | null
          reason?: string
        }
        Relationships: []
      }
      talk_content_announcements: {
        Row: {
          announcement_key: string
          category: string
          channel_id: string
          created_at: string
          details: string
          expires_at: string
          id: string
          label: string
          poster_url: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          announcement_key: string
          category?: string
          channel_id: string
          created_at?: string
          details?: string
          expires_at?: string
          id?: string
          label: string
          poster_url?: string | null
          title: string
        }
        Update: {
          announcement_key?: string
          category?: string
          channel_id?: string
          created_at?: string
          details?: string
          expires_at?: string
          id?: string
          label?: string
          poster_url?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "talk_content_announcements_channel_id_fkey"
            columns: ["channel_id"]
            isOneToOne: false
            referencedRelation: "chat_channels"
            referencedColumns: ["id"]
          },
        ]
      }
      talk_content_catalog_state: {
        Row: {
          baseline_at: string | null
          checked_at: string | null
          kind: string
          last_count: number
        }
        ComputedFields: never
        Insert: {
          baseline_at?: string | null
          checked_at?: string | null
          kind: string
          last_count?: number
        }
        Update: {
          baseline_at?: string | null
          checked_at?: string | null
          kind?: string
          last_count?: number
        }
        Relationships: []
      }
      talk_content_seen: {
        Row: {
          catalog_seen_at: string | null
          category: string
          content_id: string
          episode_seen: Json | null
          episodes_checked_at: string | null
          episodes_pending: boolean
          kind: string
          modified: string
          poster_url: string | null
          release_year: string
          title: string
        }
        ComputedFields: never
        Insert: {
          catalog_seen_at?: string | null
          category?: string
          content_id: string
          episode_seen?: Json | null
          episodes_checked_at?: string | null
          episodes_pending?: boolean
          kind: string
          modified?: string
          poster_url?: string | null
          release_year?: string
          title: string
        }
        Update: {
          catalog_seen_at?: string | null
          category?: string
          content_id?: string
          episode_seen?: Json | null
          episodes_checked_at?: string | null
          episodes_pending?: boolean
          kind?: string
          modified?: string
          poster_url?: string | null
          release_year?: string
          title?: string
        }
        Relationships: []
      }
      telegram_sports_sources: {
        Row: {
          created_at: string
          label: string | null
          telegram_user_id: number
          telegram_username: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          label?: string | null
          telegram_user_id: number
          telegram_username?: string | null
        }
        Update: {
          created_at?: string
          label?: string | null
          telegram_user_id?: number
          telegram_username?: string | null
        }
        Relationships: []
      }
      temporary_accounts: {
        Row: {
          created_at: string
          email: string
          expires_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          expires_at: string
          user_id: string
        }
        Update: {
          created_at?: string
          email?: string
          expires_at?: string
          user_id?: string
        }
        Relationships: []
      }
      ticket_categories: {
        Row: {
          color: string
          created_at: string
          description: string | null
          icon: string
          id: string
          name: string
          slug: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          color?: string
          created_at?: string
          description?: string | null
          icon?: string
          id?: string
          name: string
          slug: string
          sort_order?: number
        }
        Update: {
          color?: string
          created_at?: string
          description?: string | null
          icon?: string
          id?: string
          name?: string
          slug?: string
          sort_order?: number
        }
        Relationships: []
      }
      ticket_messages: {
        Row: {
          attachments: NonNullable<Json>
          content: string
          created_at: string
          edited_at: string | null
          id: string
          is_internal: boolean
          sender_id: string
          ticket_id: string
        }
        ComputedFields: never
        Insert: {
          attachments?: NonNullable<Json>
          content: string
          created_at?: string
          edited_at?: string | null
          id?: string
          is_internal?: boolean
          sender_id: string
          ticket_id: string
        }
        Update: {
          attachments?: NonNullable<Json>
          content?: string
          created_at?: string
          edited_at?: string | null
          id?: string
          is_internal?: boolean
          sender_id?: string
          ticket_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ticket_messages_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      ticket_ratings: {
        Row: {
          comment: string | null
          created_at: string
          id: string
          rating: number
          ticket_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          comment?: string | null
          created_at?: string
          id?: string
          rating: number
          ticket_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          comment?: string | null
          created_at?: string
          id?: string
          rating?: number
          ticket_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      ticket_remote_setup: {
        Row: {
          app_checked_at: string | null
          app_checks: NonNullable<Json>
          checks_used_at: string | null
          completed_at: string | null
          confirmed_steps: number[]
          device: string
          pending_session_id: string | null
          setup_code_expires_at: string | null
          setup_code_hash: string | null
          ticket_id: string
          updated_at: string
          verified_session_id: string | null
        }
        ComputedFields: never
        Insert: {
          app_checked_at?: string | null
          app_checks?: NonNullable<Json>
          checks_used_at?: string | null
          completed_at?: string | null
          confirmed_steps?: number[]
          device: string
          pending_session_id?: string | null
          setup_code_expires_at?: string | null
          setup_code_hash?: string | null
          ticket_id: string
          updated_at?: string
          verified_session_id?: string | null
        }
        Update: {
          app_checked_at?: string | null
          app_checks?: NonNullable<Json>
          checks_used_at?: string | null
          completed_at?: string | null
          confirmed_steps?: number[]
          device?: string
          pending_session_id?: string | null
          setup_code_expires_at?: string | null
          setup_code_hash?: string | null
          ticket_id?: string
          updated_at?: string
          verified_session_id?: string | null
        }
        Relationships: []
      }
      ticket_video_calls: {
        Row: {
          created_at: string
          ended_at: string | null
          ended_by: string | null
          id: string
          invite_expires_at: string | null
          invite_token_hash: string | null
          joined_at: string | null
          joined_by: string | null
          started_by: string
          status: string
          ticket_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          ended_at?: string | null
          ended_by?: string | null
          id?: string
          invite_expires_at?: string | null
          invite_token_hash?: string | null
          joined_at?: string | null
          joined_by?: string | null
          started_by: string
          status?: string
          ticket_id: string
        }
        Update: {
          created_at?: string
          ended_at?: string | null
          ended_by?: string | null
          id?: string
          invite_expires_at?: string | null
          invite_token_hash?: string | null
          joined_at?: string | null
          joined_by?: string | null
          started_by?: string
          status?: string
          ticket_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ticket_video_calls_ticket_id_fkey"
            columns: ["ticket_id"]
            isOneToOne: false
            referencedRelation: "tickets"
            referencedColumns: ["id"]
          },
        ]
      }
      tickets: {
        Row: {
          archived_at: string | null
          assigned_to: string | null
          category_id: string
          closed_at: string | null
          created_at: string
          id: string
          order_id: string | null
          player_channel_key: string | null
          player_channel_name: string | null
          priority: Database["public"]["Enums"]["ticket_priority"]
          remote_setup_pending: boolean
          remote_support: boolean
          status: Database["public"]["Enums"]["ticket_status"]
          subject: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          assigned_to?: string | null
          category_id: string
          closed_at?: string | null
          created_at?: string
          id?: string
          order_id?: string | null
          player_channel_key?: string | null
          player_channel_name?: string | null
          priority?: Database["public"]["Enums"]["ticket_priority"]
          remote_setup_pending?: boolean
          remote_support?: boolean
          status?: Database["public"]["Enums"]["ticket_status"]
          subject: string
          updated_at?: string
          user_id: string
        }
        Update: {
          archived_at?: string | null
          assigned_to?: string | null
          category_id?: string
          closed_at?: string | null
          created_at?: string
          id?: string
          order_id?: string | null
          player_channel_key?: string | null
          player_channel_name?: string | null
          priority?: Database["public"]["Enums"]["ticket_priority"]
          remote_setup_pending?: boolean
          remote_support?: boolean
          status?: Database["public"]["Enums"]["ticket_status"]
          subject?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tickets_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "ticket_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      tv_helper_diagnostics: {
        Row: {
          created_at: string
          device: string | null
          helper_version: string | null
          id: string
          ip_hash: string
          message: string | null
          step: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          device?: string | null
          helper_version?: string | null
          id?: string
          ip_hash: string
          message?: string | null
          step: string
        }
        Update: {
          created_at?: string
          device?: string | null
          helper_version?: string | null
          id?: string
          ip_hash?: string
          message?: string | null
          step?: string
        }
        Relationships: []
      }
      tv_remote_events: {
        Row: {
          actor_id: string | null
          created_at: string
          id: string
          kind: string
          session_id: string | null
        }
        ComputedFields: never
        Insert: {
          actor_id?: string | null
          created_at?: string
          id?: string
          kind: string
          session_id?: string | null
        }
        Update: {
          actor_id?: string | null
          created_at?: string
          id?: string
          kind?: string
          session_id?: string | null
        }
        Relationships: []
      }
      tv_remote_sessions: {
        Row: {
          claimed_at: string | null
          code_hash: string
          consented_at: string | null
          created_at: string
          customer_label: string | null
          device_name: string
          device_token_hash: string
          ended_at: string | null
          ended_by: string | null
          expires_at: string
          id: string
          ip_hash: string | null
          link_id: string | null
          link_kind: string | null
          requested_at: string | null
          staff_id: string | null
          status: string
          topic: string
        }
        ComputedFields: never
        Insert: {
          claimed_at?: string | null
          code_hash: string
          consented_at?: string | null
          created_at?: string
          customer_label?: string | null
          device_name?: string
          device_token_hash: string
          ended_at?: string | null
          ended_by?: string | null
          expires_at?: string
          id?: string
          ip_hash?: string | null
          link_id?: string | null
          link_kind?: string | null
          requested_at?: string | null
          staff_id?: string | null
          status?: string
          topic: string
        }
        Update: {
          claimed_at?: string | null
          code_hash?: string
          consented_at?: string | null
          created_at?: string
          customer_label?: string | null
          device_name?: string
          device_token_hash?: string
          ended_at?: string | null
          ended_by?: string | null
          expires_at?: string
          id?: string
          ip_hash?: string | null
          link_id?: string | null
          link_kind?: string | null
          requested_at?: string | null
          staff_id?: string | null
          status?: string
          topic?: string
        }
        Relationships: []
      }
      upcoming_event: {
        Row: {
          banner_url: string | null
          body: string
          event_date: string | null
          id: string
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          banner_url?: string | null
          body?: string
          event_date?: string | null
          id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          banner_url?: string | null
          body?: string
          event_date?: string | null
          id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      user_dnd_status: {
        Row: {
          enabled: boolean
          ends_at: string | null
          note: string | null
          reason: string | null
          starts_at: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          enabled?: boolean
          ends_at?: string | null
          note?: string | null
          reason?: string | null
          starts_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          enabled?: boolean
          ends_at?: string | null
          note?: string | null
          reason?: string | null
          starts_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_ignores: {
        Row: {
          created_at: string
          id: string
          ignored_id: string
          ignorer_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          ignored_id: string
          ignorer_id: string
        }
        Update: {
          created_at?: string
          id?: string
          ignored_id?: string
          ignorer_id?: string
        }
        Relationships: []
      }
      user_location_history: {
        Row: {
          accuracy_m: number | null
          city: string | null
          country: string | null
          created_at: string
          event_type: string
          id: string
          ip: string | null
          is_proxy: boolean | null
          is_vpn: boolean | null
          isp: string | null
          latitude: number | null
          longitude: number | null
          region: string | null
          user_agent: string | null
          user_id: string
          vpn_provider: string | null
        }
        ComputedFields: never
        Insert: {
          accuracy_m?: number | null
          city?: string | null
          country?: string | null
          created_at?: string
          event_type: string
          id?: string
          ip?: string | null
          is_proxy?: boolean | null
          is_vpn?: boolean | null
          isp?: string | null
          latitude?: number | null
          longitude?: number | null
          region?: string | null
          user_agent?: string | null
          user_id: string
          vpn_provider?: string | null
        }
        Update: {
          accuracy_m?: number | null
          city?: string | null
          country?: string | null
          created_at?: string
          event_type?: string
          id?: string
          ip?: string | null
          is_proxy?: boolean | null
          is_vpn?: boolean | null
          isp?: string | null
          latitude?: number | null
          longitude?: number | null
          region?: string | null
          user_agent?: string | null
          user_id?: string
          vpn_provider?: string | null
        }
        Relationships: []
      }
      user_nameplates: {
        Row: {
          id: string
          nameplate_id: string
          unlocked_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          nameplate_id: string
          unlocked_at?: string
          user_id: string
        }
        Update: {
          id?: string
          nameplate_id?: string
          unlocked_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_nameplates_nameplate_id_fkey"
            columns: ["nameplate_id"]
            isOneToOne: false
            referencedRelation: "nameplates"
            referencedColumns: ["id"]
          },
        ]
      }
      user_notifications: {
        Row: {
          body: string | null
          created_at: string
          id: string
          kind: string
          link_path: string | null
          read_at: string | null
          source_id: string | null
          source_type: string | null
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          body?: string | null
          created_at?: string
          id?: string
          kind: string
          link_path?: string | null
          read_at?: string | null
          source_id?: string | null
          source_type?: string | null
          title: string
          user_id: string
        }
        Update: {
          body?: string | null
          created_at?: string
          id?: string
          kind?: string
          link_path?: string | null
          read_at?: string | null
          source_id?: string | null
          source_type?: string | null
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      vault_pins: {
        Row: {
          created_at: string
          issued_at: string | null
          issued_by: string | null
          must_change: boolean
          pin_enc: string | null
          pin_hash: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          issued_at?: string | null
          issued_by?: string | null
          must_change?: boolean
          pin_enc?: string | null
          pin_hash: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          issued_at?: string | null
          issued_by?: string | null
          must_change?: boolean
          pin_enc?: string | null
          pin_hash?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      verification_checks: {
        Row: {
          created_at: string
          duplicate_device_count: number
          duplicate_ip_count: number
          email_code_verified: boolean
          email_code_verified_at: string | null
          email_disposable: boolean | null
          email_mx_ok: boolean | null
          notes: string | null
          overall_status: Database["public"]["Enums"]["verification_status"]
          turnstile_ok: boolean | null
          updated_at: string
          user_id: string
          verified_at: string | null
          verified_by: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          duplicate_device_count?: number
          duplicate_ip_count?: number
          email_code_verified?: boolean
          email_code_verified_at?: string | null
          email_disposable?: boolean | null
          email_mx_ok?: boolean | null
          notes?: string | null
          overall_status?: Database["public"]["Enums"]["verification_status"]
          turnstile_ok?: boolean | null
          updated_at?: string
          user_id: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Update: {
          created_at?: string
          duplicate_device_count?: number
          duplicate_ip_count?: number
          email_code_verified?: boolean
          email_code_verified_at?: string | null
          email_disposable?: boolean | null
          email_mx_ok?: boolean | null
          notes?: string | null
          overall_status?: Database["public"]["Enums"]["verification_status"]
          turnstile_ok?: boolean | null
          updated_at?: string
          user_id?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: []
      }
      vpn_accounts: {
        Row: {
          created_at: string
          cred_cipher: string
          credential_id: string
          device_id: string | null
          enabled: boolean
          expire_at: string | null
          id: string
          remote_active: boolean
          server_id: number | null
          server_name: string | null
          source: string
          status: string | null
          status_detail: string | null
          updated_at: string
          user_id: string
          username: string
          vpnr_account_id: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          cred_cipher: string
          credential_id: string
          device_id?: string | null
          enabled?: boolean
          expire_at?: string | null
          id?: string
          remote_active?: boolean
          server_id?: number | null
          server_name?: string | null
          source?: string
          status?: string | null
          status_detail?: string | null
          updated_at?: string
          user_id: string
          username: string
          vpnr_account_id: number
        }
        Update: {
          created_at?: string
          cred_cipher?: string
          credential_id?: string
          device_id?: string | null
          enabled?: boolean
          expire_at?: string | null
          id?: string
          remote_active?: boolean
          server_id?: number | null
          server_name?: string | null
          source?: string
          status?: string | null
          status_detail?: string | null
          updated_at?: string
          user_id?: string
          username?: string
          vpnr_account_id?: number
        }
        Relationships: []
      }
      vpn_connections: {
        Row: {
          account_id: string | null
          connection_number: number
          device_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          account_id?: string | null
          connection_number: number
          device_id?: string | null
          user_id: string
        }
        Update: {
          account_id?: string | null
          connection_number?: number
          device_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "vpn_connections_account_id_fkey"
            columns: ["account_id"]
            isOneToOne: true
            referencedRelation: "vpn_accounts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vpn_connections_device_id_fkey"
            columns: ["device_id"]
            isOneToOne: true
            referencedRelation: "player_devices"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vpn_connections_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      vpn_providers: {
        Row: {
          auth_kind: string
          created_at: string
          credentials_help: string | null
          enabled: boolean
          host_template: string | null
          id: string
          name: string
          picker: string
          sort: number
        }
        ComputedFields: never
        Insert: {
          auth_kind?: string
          created_at?: string
          credentials_help?: string | null
          enabled?: boolean
          host_template?: string | null
          id: string
          name: string
          picker?: string
          sort?: number
        }
        Update: {
          auth_kind?: string
          created_at?: string
          credentials_help?: string | null
          enabled?: boolean
          host_template?: string | null
          id?: string
          name?: string
          picker?: string
          sort?: number
        }
        Relationships: []
      }
      vpn_purchases: {
        Row: {
          completed_at: string | null
          connections: number
          created_at: string
          credential_id: string
          days: number
          device_id: string
          order_id: string
          paid_until: string
          pence: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          connections?: number
          created_at?: string
          credential_id: string
          days: number
          device_id: string
          order_id: string
          paid_until: string
          pence: number
          user_id: string
        }
        Update: {
          completed_at?: string | null
          connections?: number
          created_at?: string
          credential_id?: string
          days?: number
          device_id?: string
          order_id?: string
          paid_until?: string
          pence?: number
          user_id?: string
        }
        Relationships: []
      }
      vpn_subscriptions: {
        Row: {
          active: boolean
          credential_id: string
          order_id: string | null
          paid_until: string | null
          slots: number
          source: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          credential_id: string
          order_id?: string | null
          paid_until?: string | null
          slots?: number
          source?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          active?: boolean
          credential_id?: string
          order_id?: string | null
          paid_until?: string | null
          slots?: number
          source?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      wc_entrants: {
        Row: {
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          user_id?: string
        }
        Relationships: []
      }
      wc_fixtures: {
        Row: {
          away_pens: number | null
          away_reds: number
          away_score: number | null
          away_seed: string | null
          away_team: string
          created_at: string
          group_label: string | null
          home_pens: number | null
          home_reds: number
          home_score: number | null
          home_seed: string | null
          home_team: string
          id: string
          kickoff_at: string
          match_no: number | null
          minute: number | null
          minute_added: number | null
          pen_winner: string | null
          stage: string
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          away_pens?: number | null
          away_reds?: number
          away_score?: number | null
          away_seed?: string | null
          away_team: string
          created_at?: string
          group_label?: string | null
          home_pens?: number | null
          home_reds?: number
          home_score?: number | null
          home_seed?: string | null
          home_team: string
          id?: string
          kickoff_at: string
          match_no?: number | null
          minute?: number | null
          minute_added?: number | null
          pen_winner?: string | null
          stage: string
          status?: string
          updated_at?: string
        }
        Update: {
          away_pens?: number | null
          away_reds?: number
          away_score?: number | null
          away_seed?: string | null
          away_team?: string
          created_at?: string
          group_label?: string | null
          home_pens?: number | null
          home_reds?: number
          home_score?: number | null
          home_seed?: string | null
          home_team?: string
          id?: string
          kickoff_at?: string
          match_no?: number | null
          minute?: number | null
          minute_added?: number | null
          pen_winner?: string | null
          stage?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      wc_guest_entrants: {
        Row: {
          created_at: string
          display_name: string
          email: string
          id: string
          pin_hash: string
          pin_reset_expires_at: string | null
          pin_reset_hash: string | null
          pin_salt: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          display_name: string
          email: string
          id?: string
          pin_hash: string
          pin_reset_expires_at?: string | null
          pin_reset_hash?: string | null
          pin_salt: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_name?: string
          email?: string
          id?: string
          pin_hash?: string
          pin_reset_expires_at?: string | null
          pin_reset_hash?: string | null
          pin_salt?: string
          updated_at?: string
        }
        Relationships: []
      }
      wc_prediction_reminders: {
        Row: {
          created_at: string
          entrant_id: string
          entrant_kind: string
          recipient_email: string
          sent_date: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          entrant_id: string
          entrant_kind: string
          recipient_email: string
          sent_date: string
        }
        Update: {
          created_at?: string
          entrant_id?: string
          entrant_kind?: string
          recipient_email?: string
          sent_date?: string
        }
        Relationships: []
      }
      wc_predictions: {
        Row: {
          away_pred: number
          created_at: string
          fixture_id: string
          guest_id: string | null
          home_pred: number
          id: string
          pen_winner_pred: string | null
          points: number | null
          updated_at: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          away_pred: number
          created_at?: string
          fixture_id: string
          guest_id?: string | null
          home_pred: number
          id?: string
          pen_winner_pred?: string | null
          points?: number | null
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          away_pred?: number
          created_at?: string
          fixture_id?: string
          guest_id?: string | null
          home_pred?: number
          id?: string
          pen_winner_pred?: string | null
          points?: number | null
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "wc_predictions_fixture_id_fkey"
            columns: ["fixture_id"]
            isOneToOne: false
            referencedRelation: "wc_fixtures"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "wc_predictions_guest_id_fkey"
            columns: ["guest_id"]
            isOneToOne: false
            referencedRelation: "wc_guest_entrants"
            referencedColumns: ["id"]
          },
        ]
      }
      wc_sync_state: {
        Row: {
          id: number
          request_id: number | null
        }
        ComputedFields: never
        Insert: {
          id: number
          request_id?: number | null
        }
        Update: {
          id?: number
          request_id?: number | null
        }
        Relationships: []
      }
      wise_email_payments: {
        Row: {
          amount_cents: number
          auto_matched: boolean
          created_at: string
          currency: string
          excerpt: string
          id: string
          matched_order_id: string | null
          received_at: string
          reference: string
          sender_name: string | null
          subject: string
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          auto_matched?: boolean
          created_at?: string
          currency?: string
          excerpt?: string
          id?: string
          matched_order_id?: string | null
          received_at?: string
          reference?: string
          sender_name?: string | null
          subject?: string
        }
        Update: {
          amount_cents?: number
          auto_matched?: boolean
          created_at?: string
          currency?: string
          excerpt?: string
          id?: string
          matched_order_id?: string | null
          received_at?: string
          reference?: string
          sender_name?: string | null
          subject?: string
        }
        Relationships: [
          {
            foreignKeyName: "wise_email_payments_matched_order_id_fkey"
            columns: ["matched_order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      app_credentials: {
        Row: {
          account_number: number | null
          account_type: string | null
          app_login_name: string | null
          created_at: string | null
          created_by: string | null
          expiry_at: string | null
          id: string | null
          notes: string | null
          owner_id: string | null
          password: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          account_number?: number | null
          account_type?: string | null
          app_login_name?: string | null
          created_at?: string | null
          created_by?: string | null
          expiry_at?: string | null
          id?: string | null
          notes?: string | null
          owner_id?: string | null
          password?: string | null
          updated_at?: string | null
        }
        Update: {
          account_number?: number | null
          account_type?: string | null
          app_login_name?: string | null
          created_at?: string | null
          created_by?: string | null
          expiry_at?: string | null
          id?: string | null
          notes?: string | null
          owner_id?: string | null
          password?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      boro_leaderboard: {
        Row: {
          avatar_url: string | null
          display_name: string | null
          exact_count: number | null
          goal_diff_count: number | null
          is_guest: boolean | null
          predictions_made: number | null
          predictions_scored: number | null
          result_count: number | null
          total_points: number | null
          user_id: string | null
          username: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      fantasy_leaderboard: {
        Row: {
          avatar_url: string | null
          display_name: string | null
          entrant_id: string | null
          gameweeks_scored: number | null
          is_guest: boolean | null
          squads_entered: number | null
          team_name: string | null
          total_hits: number | null
          total_points: number | null
          username: string | null
        }
        ComputedFields: never
        Relationships: []
      }
      gate_messages: {
        Row: {
          application_id: string | null
          content: string | null
          created_at: string | null
          id: string | null
          sender_id: string | null
        }
        ComputedFields: never
        Insert: {
          application_id?: string | null
          content?: string | null
          created_at?: string | null
          id?: string | null
          sender_id?: string | null
        }
        Update: {
          application_id?: string | null
          content?: string | null
          created_at?: string | null
          id?: string | null
          sender_id?: string | null
        }
        Relationships: []
      }
      orders: {
        Row: {
          completed_at: string | null
          completed_by: string | null
          created_at: string | null
          credential_id: string | null
          customer_type: string | null
          discount_cents: number | null
          discount_code: string | null
          email: string | null
          existing_username: string | null
          id: string | null
          manual_pay_method: string | null
          notes: string | null
          order_ref: string | null
          paid_at: string | null
          paid_by: string | null
          shipping_address: string | null
          shipping_name: string | null
          status: string | null
          total_cents: number | null
          updated_at: string | null
          user_id: string | null
          wants_adult_content: boolean | null
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string | null
          credential_id?: string | null
          customer_type?: string | null
          discount_cents?: number | null
          discount_code?: string | null
          email?: string | null
          existing_username?: string | null
          id?: string | null
          manual_pay_method?: string | null
          notes?: string | null
          order_ref?: string | null
          paid_at?: string | null
          paid_by?: string | null
          shipping_address?: string | null
          shipping_name?: string | null
          status?: string | null
          total_cents?: number | null
          updated_at?: string | null
          user_id?: string | null
          wants_adult_content?: boolean | null
        }
        Update: {
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string | null
          credential_id?: string | null
          customer_type?: string | null
          discount_cents?: number | null
          discount_code?: string | null
          email?: string | null
          existing_username?: string | null
          id?: string | null
          manual_pay_method?: string | null
          notes?: string | null
          order_ref?: string | null
          paid_at?: string | null
          paid_by?: string | null
          shipping_address?: string | null
          shipping_name?: string | null
          status?: string | null
          total_cents?: number | null
          updated_at?: string | null
          user_id?: string | null
          wants_adult_content?: boolean | null
        }
        Relationships: []
      }
      user_ip_logs: {
        Row: {
          created_at: string | null
          id: string | null
          ip: string | null
          user_agent: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string | null
          ip?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string | null
          ip?: string | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      wc_leaderboard: {
        Row: {
          avatar_url: string | null
          display_name: string | null
          exact_count: number | null
          goal_diff_count: number | null
          is_guest: boolean | null
          pen_win_count: number | null
          predictions_made: number | null
          predictions_scored: number | null
          result_count: number | null
          total_points: number | null
          user_id: string | null
          username: string | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      account_helper_reply: {
        Args: { _choice: string; _ticket_id: string }
        Returns: string
      }
      activate_due_status_maintenance: {
        Args: { _lead_minutes?: number }
        Returns: number
      }
      active_enabler_login_pin: {
        Args: { _id: string; _scope: string }
        Returns: Json
      }
      active_profile_credential: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      ad_event_stats: {
        Args: { _days?: number }
        Returns: {
          ad_slot_id: string
          clicks: number
          day: string
          impressions: number
          page_path: string
          slot_key: string
        }[]
      }
      add_player_watch_seconds: {
        Args: { _device: string; _kind: string; _seconds: number }
        Returns: undefined
      }
      admin_adjust_referral_credit: {
        Args: { p_amount_pence: number; p_reason: string; p_user: string }
        Returns: number
      }
      admin_allocate_customer_account_package: {
        Args: {
          p_account_id: string
          p_customer_id: string
          p_product_id: string
        }
        Returns: undefined
      }
      admin_allocate_customer_package: {
        Args: { p_customer_id: string; p_product_id: string }
        Returns: undefined
      }
      admin_award_referral_month: {
        Args: { p_credential_id: string; p_order_id: string }
        Returns: string
      }
      admin_clock_in_staff: { Args: { _user_id: string }; Returns: string }
      admin_complete_manual_order: {
        Args: { _method?: string; _order_id: string; _reference?: string }
        Returns: undefined
      }
      admin_complete_paid_order: {
        Args: { _order_id: string }
        Returns: undefined
      }
      admin_correct_payment_reference: {
        Args: { _order_id: string; _reference: string }
        Returns: number
      }
      admin_create_manual_order:
        | { Args: { _customer_name: string; _items: Json }; Returns: string }
        | {
            Args: {
              _customer_name: string
              _items: Json
              _method?: string
              _reference?: string
            }
            Returns: string
          }
        | {
            Args: {
              _created_at?: string
              _customer_name: string
              _items: Json
              _method?: string
              _reference?: string
            }
            Returns: string
          }
      admin_create_manual_order_v2: {
        Args: {
          _created_at?: string
          _customer_kind?: string
          _customer_name: string
          _discount_cents?: number
          _email?: string
          _items: Json
          _method: string
        }
        Returns: string
      }
      admin_create_manual_order_v3: {
        Args: {
          _account_id?: string
          _created_at?: string
          _customer_id?: string
          _customer_kind?: string
          _customer_name: string
          _discount_cents?: number
          _email?: string
          _items: Json
          _method: string
        }
        Returns: string
      }
      admin_create_manual_order_v4: {
        Args: {
          _account_id?: string
          _created_at?: string
          _customer_id?: string
          _customer_kind?: string
          _customer_name: string
          _discount_cents?: number
          _email?: string
          _items: Json
          _method: string
          _skip_registration?: boolean
        }
        Returns: string
      }
      admin_create_manual_order_v5: {
        Args: {
          _account_id?: string
          _created_at?: string
          _customer_id?: string
          _customer_kind?: string
          _customer_name: string
          _discount_cents?: number
          _email?: string
          _items: Json
          _method: string
          _site_user_id?: string
          _skip_registration?: boolean
        }
        Returns: string
      }
      admin_customer_card_credentials: {
        Args: { p_owner: string }
        Returns: {
          account_number: number
          account_type: string
          app_login_name: string
          created_at: string
          created_by: string
          expiry_at: string
          id: string
          notes: string
          owner_id: string
          password: string
          updated_at: string
        }[]
      }
      admin_customer_is_hidden: {
        Args: { p_display_name: string; p_user_id: string; p_username: string }
        Returns: boolean
      }
      admin_customer_player_links: {
        Args: Record<PropertyKey, never>
        Returns: {
          account_id: string
          customer_id: string
          device_count: number
          login: string
        }[]
      }
      admin_customer_portal_code: {
        Args: { p_user_id: string }
        Returns: string
      }
      admin_customer_subscription_details: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      admin_customer_subscription_list: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      admin_customer_subscriptions: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      admin_customer_subscriptions_with_tenure: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      admin_delete_customer_credential: {
        Args: { p_credential: string; p_owner: string }
        Returns: boolean
      }
      admin_delete_order: { Args: { _order_id: string }; Returns: Json }
      admin_ensure_customer_number: { Args: { _id: string }; Returns: number }
      admin_feed_switch_summary: {
        Args: { p_hours?: number }
        Returns: {
          category: string
          content_name: string
          devices: number
          frame_rate: number
          last_at: string
          picture: number
          provider_restart: number
          sound: number
          stalled: number
          switches: number
          timing: number
        }[]
      }
      admin_get_user_location_history: {
        Args: { _limit?: number; _user_id: string }
        Returns: {
          accuracy_m: number | null
          city: string | null
          country: string | null
          created_at: string
          event_type: string
          id: string
          ip: string | null
          is_proxy: boolean | null
          is_vpn: boolean | null
          isp: string | null
          latitude: number | null
          longitude: number | null
          region: string | null
          user_agent: string | null
          user_id: string
          vpn_provider: string | null
        }[]
        SetofOptions: {
          from: "*"
          to: "user_location_history"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      admin_group_manual_customer_order: {
        Args: {
          p_account_id?: string
          p_customer_id: string
          p_order_id: string
        }
        Returns: undefined
      }
      admin_link_manual_player: {
        Args: { p_account: string; p_code_hash: string; p_customer: string }
        Returns: number
      }
      admin_list_user_ips_for_vpn_backfill: {
        Args: Record<PropertyKey, never>
        Returns: {
          ip: string
          user_id: string
        }[]
      }
      admin_manual_credentials: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      admin_manual_customer_checkout_email: {
        Args: { p_customer_id: string; p_order_id: string }
        Returns: Json
      }
      admin_manual_customer_checkout_options: {
        Args: { p_customer_id: string }
        Returns: Json
      }
      admin_manual_customer_email: {
        Args: { p_customer_id: string }
        Returns: string
      }
      admin_manual_customer_emails: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      admin_manual_customer_orders: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      admin_mark_manual_order_paid: {
        Args: { p_order_id: string }
        Returns: Json
      }
      admin_order_site_users: {
        Args: Record<PropertyKey, never>
        Returns: {
          display_name: string
          email: string
          id: string
          username: string
        }[]
      }
      admin_order_stage_counts: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      admin_profile_roles: {
        Args: { p_owner: string }
        Returns: {
          credential_id: string
          role: string
        }[]
      }
      admin_referral_credit_balances: {
        Args: Record<PropertyKey, never>
        Returns: {
          balance_pence: number
          user_id: string
        }[]
      }
      admin_reset_customer_portal: {
        Args: { p_user_id: string }
        Returns: string
      }
      admin_revoke_user_sessions: {
        Args: { _keep_session: string; _target: string }
        Returns: number
      }
      admin_set_account_setup: {
        Args: { p_done: boolean; p_order_id: string }
        Returns: string
      }
      admin_set_customer_account_renewed: {
        Args: {
          p_account_id: string
          p_customer_id: string
          p_renewed_date: string
        }
        Returns: undefined
      }
      admin_set_customer_first_subscription: {
        Args: { p_customer_id: string; p_first_subscription_date: string }
        Returns: undefined
      }
      admin_set_customer_last_renewed: {
        Args: { p_customer_id: string; p_renewed_date: string }
        Returns: undefined
      }
      admin_set_customer_list_username: {
        Args: { p_customer_id: string; p_username: string }
        Returns: undefined
      }
      admin_set_manual_customer_email: {
        Args: { p_customer_id: string; p_email: string }
        Returns: undefined
      }
      admin_set_manual_customer_expiry: {
        Args: { p_expiry_at: string; p_order_id: string }
        Returns: undefined
      }
      admin_set_manual_customer_login: {
        Args: { p_login_name: string; p_order_id: string; p_password?: string }
        Returns: undefined
      }
      admin_set_manual_customer_name: {
        Args: { p_customer_id: string; p_name: string }
        Returns: undefined
      }
      admin_set_manual_registration: {
        Args: { p_order_id: string; p_skip: boolean }
        Returns: boolean
      }
      admin_set_profile_roles: {
        Args: { p_credential: string; p_roles: string[] }
        Returns: undefined
      }
      admin_upsert_signup_vpn: {
        Args: {
          _city: string
          _country: string
          _ip: string
          _is_proxy: boolean
          _is_vpn: boolean
          _isp: string
          _region: string
          _user_id: string
          _vpn_provider: string
          _vpn_raw: Json
        }
        Returns: undefined
      }
      admin_user_session_info: {
        Args: { _target: string }
        Returns: {
          last_sign_in: string
          session_count: number
        }[]
      }
      admin_vpn_subscriber_lookup: {
        Args: { p_credential_id?: string; p_query?: string }
        Returns: {
          app_login_name: string
          expiry_at: string
          id: string
          owner_id: string
          subscriber_username: string
        }[]
      }
      answer_tv_request: {
        Args: { _id: string; _link_id?: string; _link_kind?: string }
        Returns: {
          device_name: string
          id: string
          topic: string
        }[]
      }
      app_credentials_visible: {
        Args: Record<PropertyKey, never>
        Returns: {
          account_number: number
          account_type: string
          app_login_name: string
          created_at: string
          created_by: string
          expiry_at: string
          id: string
          notes: string
          owner_id: string
          password: string
          updated_at: string
        }[]
      }
      app_encrypt: { Args: { p: string }; Returns: string }
      app_login_name_exists: { Args: { _name: string }; Returns: boolean }
      application_access_status: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      application_consume_backup: {
        Args: { p_hash: string; p_user: string }
        Returns: boolean
      }
      application_portal_required: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      application_request_guard: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      application_revoke_dashboard: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      application_scope_open: { Args: { p_scope: string }; Returns: boolean }
      application_screen_open: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      application_screen_status: {
        Args: { p_activity?: boolean; p_lock?: boolean }
        Returns: Json
      }
      apply_blacklist_ban: { Args: { _user_id: string }; Returns: undefined }
      apply_customer_nameplate: {
        Args: { _user_id: string }
        Returns: undefined
      }
      apply_enabler_confirmation: {
        Args: { _hash: string; _id: string; _kind: string }
        Returns: string
      }
      apply_referral_credit: { Args: { p_order_id: string }; Returns: number }
      archive_old_closed_tickets: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      arm_epg_retry: { Args: Record<PropertyKey, never>; Returns: undefined }
      assign_customer_number: { Args: { _user_id: string }; Returns: number }
      assign_numbered_player_vpn: {
        Args: {
          p_number?: number
          p_owner: string
          p_source?: string
          p_target: string
        }
        Returns: Json
      }
      assign_pending_tickets: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      bm_inbox_action: {
        Args: { _action: string; _body?: string; _target: string }
        Returns: string
      }
      bm_inbox_allowed: { Args: { _uid: string }; Returns: boolean }
      bm_inbox_can_message: {
        Args: { _recipient: string; _sender: string }
        Returns: boolean
      }
      bm_inbox_delete_many: { Args: { _ids?: string[] }; Returns: number }
      bm_inbox_delete_messages: {
        Args: { _ids?: string[]; _thread: string }
        Returns: Json
      }
      bm_inbox_image_allowed: { Args: { _path: string }; Returns: boolean }
      bm_inbox_my_privacy: { Args: Record<PropertyKey, never>; Returns: string }
      bm_inbox_review: {
        Args: { _id?: string; _status?: string }
        Returns: Json
      }
      bm_inbox_send_image: {
        Args: { _caption?: string; _path: string; _thread: string }
        Returns: string
      }
      bm_inbox_set_privacy: { Args: { _value: string }; Returns: string }
      bm_inbox_state: { Args: { _thread?: string }; Returns: Json }
      boro_score_fixture: { Args: { _fixture_id: string }; Returns: undefined }
      caller_is_approved_member_or_staff: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      caller_is_staff_or_fan_zone: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      can_in_channel: {
        Args: { _action: string; _channel: string; _user: string }
        Returns: boolean
      }
      can_pay_by_bank_transfer: { Args: { _user_id: string }; Returns: boolean }
      check_admin_unlock_lockout: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      checkout_app_login: {
        Args: { p_password: string; p_token: string }
        Returns: {
          account_type: string
          app_login_name: string
          expiry_at: string
          password: string
        }[]
      }
      checkout_auto_post: {
        Args: { p_key: string; p_order: string; p_values: Json }
        Returns: undefined
      }
      checkout_order_vals: { Args: { p_order: string }; Returns: Json }
      claim_checkout_access: { Args: { p_token: string }; Returns: boolean }
      claim_checkout_payment_lock: {
        Args: { p_order: string; p_seconds?: number }
        Returns: boolean
      }
      claim_epg_feed: {
        Args: { p_code: string; p_wake?: string }
        Returns: string
      }
      claim_invite_access: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      claim_profile_password_attempt: {
        Args: { _owner: string; _session: string }
        Returns: boolean
      }
      claim_tv_pair_code: {
        Args: {
          _code: string
          _customer?: string
          _link_id?: string
          _link_kind?: string
        }
        Returns: {
          device_name: string
          id: string
          topic: string
        }[]
      }
      cleanup_old_chat_messages: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      clear_admin_unlock_failures: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      clear_fan_dm_threads: { Args: { _threads: string[] }; Returns: number }
      close_ticket: { Args: { _ticket_id: string }; Returns: undefined }
      confirm_manual_renewal_cancel: {
        Args: { p_confirm?: boolean; p_order_id: string }
        Returns: Json
      }
      connect_ticket_helper_code: {
        Args: { _code: string; _ticket_id: string }
        Returns: string
      }
      connect_ticket_remote_setup: {
        Args: { _ticket_id: string }
        Returns: boolean
      }
      consume_enabler_connection: {
        Args: { _id: string; _kind: string }
        Returns: boolean
      }
      create_app_role: {
        Args: { _label: string; _name: string }
        Returns: undefined
      }
      create_my_checkout_link: {
        Args: { p_method: string; p_order_id: string }
        Returns: {
          password: string
          token: string
        }[]
      }
      create_player_fault_ticket: {
        Args: {
          _category: string
          _device: string
          _device_id: string
          _issue: string
          _title: string
          _version: string
        }
        Returns: Json
      }
      customer_has_approved_member_role: {
        Args: { p_roles: Database["public"]["Enums"]["app_role"][] }
        Returns: boolean
      }
      customer_nameplate_for_gender: {
        Args: { _gender?: string }
        Returns: string
      }
      customer_nameplate_is_default: {
        Args: { _nameplate_id: string }
        Returns: boolean
      }
      customer_number_is_weak: { Args: { n: number }; Returns: boolean }
      customer_profile_restricted: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      decide_cover_request: {
        Args: { _approve: boolean; _id: string }
        Returns: string
      }
      decide_early_finish: {
        Args: { _approve: boolean; _id: string }
        Returns: string
      }
      decide_player_login: {
        Args: { p_approve: boolean; p_credential: string; p_id: string }
        Returns: string
      }
      decide_shift_swap: {
        Args: { _approve: boolean; _id: string }
        Returns: string
      }
      delete_app_role: { Args: { _name: string }; Returns: undefined }
      device_login_player_number: {
        Args: { _login: string; _owner: string }
        Returns: number
      }
      device_switch_profile_by_number: {
        Args: { _device: string; _number: string }
        Returns: string
      }
      directory_extra_profiles: {
        Args: Record<PropertyKey, never>
        Returns: {
          account_number: number
          app_login_name: string
          created_at: string
          credential_id: string
          owner_id: string
        }[]
      }
      directory_member_roles: {
        Args: Record<PropertyKey, never>
        Returns: {
          role: string
          user_id: string
        }[]
      }
      dispatch_epg_demand: { Args: Record<PropertyKey, never>; Returns: number }
      email_is_account_holder: { Args: { _email: string }; Returns: boolean }
      enabler_pin_owner: {
        Args: {
          _pin: Omit<
            Database["public"]["Tables"]["enabler_login_pins"]["Row"],
            Database["public"]["Tables"]["enabler_login_pins"]["ComputedFields"]
          >
        }
        Returns: string
      }
      enabler_refresh_task: {
        Args: {
          _checks?: Json
          _helper_hash?: string
          _request_id?: string
          _token_hash: string
        }
        Returns: Json
      }
      end_tv_session: { Args: { _id: string }; Returns: undefined }
      expire_new_content_tv: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      export_app_credentials_for_backup: {
        Args: Record<PropertyKey, never>
        Returns: {
          app_login_name: string
          created_at: string
          created_by: string
          expiry_at: string
          id: string
          notes: string
          owner_id: string
          password: string
          updated_at: string
        }[]
      }
      fail_epg_import: {
        Args: { p_code: string; p_error: string; p_run: string }
        Returns: undefined
      }
      fan_zone_active_ban: {
        Args: { _user_id: string }
        Returns: {
          banned_by: string
          banned_by_name: string
          created_at: string
          expires_at: string
          id: string
          reason: string
          user_id: string
        }[]
      }
      fan_zone_active_mute: {
        Args: { _user_id?: string }
        Returns: {
          created_at: string
          expires_at: string
          id: string
          muted_by: string
          muted_by_name: string
          reason: string
          user_id: string
        }[]
      }
      fan_zone_admin_avatar: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      fan_zone_aliases: {
        Args: { _ids: string[] }
        Returns: {
          fan_alias: string
          fan_avatar_url: string
          user_id: string
        }[]
      }
      fan_zone_appeal_staff: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      fan_zone_avatar_locked: { Args: { _user_id: string }; Returns: boolean }
      fan_zone_ban: {
        Args: { _minutes: number; _reason: string; _user_id: string }
        Returns: string
      }
      fan_zone_block: { Args: { _other: string }; Returns: undefined }
      fan_zone_can_view_profile: {
        Args: { _owner: string; _viewer: string }
        Returns: boolean
      }
      fan_zone_default_avatar_url: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      fan_zone_friend_list: {
        Args: { _target_user_id: string }
        Returns: {
          fan_alias: string
          fan_avatar_url: string
          friendship_id: string
          mutual: boolean
          user_id: string
        }[]
      }
      fan_zone_hide_friends: {
        Args: { _ids: string[] }
        Returns: {
          hide_friends: boolean
          user_id: string
        }[]
      }
      fan_zone_moderator_avatar: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      fan_zone_mute: {
        Args: { _minutes: number; _reason: string; _user_id: string }
        Returns: string
      }
      fan_zone_privacy: {
        Args: { _ids: string[] }
        Returns: {
          can_view: boolean
          is_private: boolean
          privacy_audience: string
          user_id: string
        }[]
      }
      fan_zone_protected_user_ids: {
        Args: Record<PropertyKey, never>
        Returns: {
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }[]
      }
      fan_zone_set_hide_friends: { Args: { _hide: boolean }; Returns: boolean }
      fan_zone_set_privacy: {
        Args: { _audience?: string; _private: boolean }
        Returns: boolean
      }
      fan_zone_set_profile_viewers: {
        Args: { _viewers: string[] }
        Returns: number
      }
      fan_zone_staff_directory: {
        Args: Record<PropertyKey, never>
        Returns: {
          fan_alias: string
          fan_avatar_url: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }[]
      }
      fan_zone_unban: { Args: { _user_id: string }; Returns: undefined }
      fan_zone_unblock: { Args: { _other: string }; Returns: undefined }
      fan_zone_unmute: { Args: { _user_id: string }; Returns: undefined }
      fantasy_calc_points:
        | {
            Args: {
              _assists: number
              _bonus: number
              _conceded: number
              _fouls_committed?: number
              _fouls_suffered?: number
              _goals: number
              _minutes: number
              _offsides?: number
              _own_goals: number
              _pens_missed: number
              _pens_saved: number
              _pos: string
              _reds: number
              _saves: number
              _shots?: number
              _shots_faced?: number
              _shots_on_target?: number
              _yellows: number
            }
            Returns: number
          }
        | {
            Args: {
              _assists: number
              _bonus: number
              _conceded: number
              _fouls_committed?: number
              _fouls_suffered?: number
              _goals: number
              _minutes: number
              _offsides?: number
              _own_goals: number
              _pens_missed: number
              _pens_saved: number
              _pos: string
              _reds: number
              _saves: number
              _shots?: number
              _shots_faced?: number
              _shots_on_target?: number
              _started?: boolean
              _yellows: number
            }
            Returns: number
          }
      fantasy_points_for: {
        Args: {
          _pos: string
          _started: boolean
          s: Omit<
            Database["public"]["Tables"]["fantasy_player_stats"]["Row"],
            Database["public"]["Tables"]["fantasy_player_stats"]["ComputedFields"]
          >
        }
        Returns: number
      }
      fantasy_score_gameweek: {
        Args: { _gameweek_id: string }
        Returns: undefined
      }
      finish_epg_import: {
        Args: { p_code: string; p_counts: Json; p_run: string }
        Returns: undefined
      }
      finish_ticket_remote_setup: {
        Args: { _ticket_id: string }
        Returns: boolean
      }
      forum_board_allows: {
        Args: { _action: string; _board: string; _user: string }
        Returns: boolean
      }
      forum_increment_view: { Args: { _topic: string }; Returns: undefined }
      forum_mention_candidates: {
        Args: Record<PropertyKey, never>
        Returns: {
          avatar_url: string
          display_name: string
          is_staff: boolean
          staff_role: Database["public"]["Enums"]["app_role"]
          user_id: string
          username: string
        }[]
      }
      forum_move_topic: {
        Args: { _new_board_id: string; _topic_id: string }
        Returns: undefined
      }
      forum_reported_posts: {
        Args: { _ids: string[] }
        Returns: {
          report_count: number
          target_id: string
        }[]
      }
      gate_alert_suppressed: { Args: { _uid: string }; Returns: boolean }
      get_active_mute: { Args: { _user_id: string }; Returns: string }
      get_boro_final_reminder_recipients: {
        Args: Record<PropertyKey, never>
        Returns: {
          display_name: string
          entrant_id: string
          entrant_kind: string
          fixture_id: string
          fixture_label: string
          kickoff_at: string
          lock_at: string
          recipient_email: string
        }[]
      }
      get_boro_reminder_recipients: {
        Args: Record<PropertyKey, never>
        Returns: {
          display_name: string
          entrant_id: string
          entrant_kind: string
          missing_count: number
          next_kickoff_at: string
          recipient_email: string
        }[]
      }
      get_customer_number: { Args: { p_user_id: string }; Returns: number }
      get_fan_zone_profile: {
        Args: { _user_id: string }
        Returns: {
          bio: string
          can_view: boolean
          fan_alias: string
          fan_avatar_url: string
          fav_player: string
          has_blocked_me: boolean
          is_blocked_by_me: boolean
          is_private: boolean
          joined_at: string
          matchday_memory: string
          supporter_since: number
          user_id: string
        }[]
      }
      get_fantasy_final_reminder_recipients: {
        Args: Record<PropertyKey, never>
        Returns: {
          display_name: string
          entrant_id: string
          entrant_kind: string
          fixture_label: string
          gameweek_id: string
          gw_number: number
          kickoff_at: string
          lock_at: string
          recipient_email: string
        }[]
      }
      get_fantasy_reminder_recipients: {
        Args: Record<PropertyKey, never>
        Returns: {
          display_name: string
          entrant_id: string
          entrant_kind: string
          fixture_label: string
          gameweek_id: string
          gw_number: number
          missing_count: number
          next_kickoff_at: string
          recipient_email: string
        }[]
      }
      get_invite_leaderboard: {
        Args: Record<PropertyKey, never>
        Returns: {
          avatar_url: string
          display_name: string
          total_count: number
          used_count: number
          user_id: string
          username: string
        }[]
      }
      get_job_application_by_token: { Args: { _token: string }; Returns: Json }
      get_job_application_secure: {
        Args: { _password: string; _token: string }
        Returns: Json
      }
      get_my_customer_portal_code: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      get_my_order_chat_access: {
        Args: { p_order_id: string }
        Returns: {
          password: string
          token: string
        }[]
      }
      get_or_create_enabler_login_pin: {
        Args: {
          _id: string
          _pin_encrypted: string
          _pin_hash: string
          _scope: string
        }
        Returns: Json
      }
      get_or_create_fan_dm_thread: { Args: { _other: string }; Returns: string }
      get_pending_expiry_reminders: {
        Args: { _kind: string }
        Returns: {
          app_login_name: string
          credential_id: string
          expiry_at: string
          owner_id: string
          recipient_email: string
        }[]
      }
      get_vpn_user_ids: { Args: Record<PropertyKey, never>; Returns: string[] }
      get_wc_reminder_recipients: {
        Args: Record<PropertyKey, never>
        Returns: {
          display_name: string
          entrant_id: string
          entrant_kind: string
          missing_count: number
          next_kickoff_at: string
          recipient_email: string
        }[]
      }
      handover_tickets_for_break:
        | { Args: { _kind: string }; Returns: Json }
        | { Args: { _for?: string; _kind: string }; Returns: Json }
      has_any_role: {
        Args: {
          _roles: Database["public"]["Enums"]["app_role"][]
          _user_id: string
        }
        Returns: boolean
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      ingest_new_content_tv: { Args: { _rows: Json }; Returns: Json }
      insert_my_location_event: {
        Args: {
          _accuracy_m?: number
          _city: string
          _country: string
          _event_type: string
          _ip: string
          _is_proxy: boolean
          _is_vpn: boolean
          _isp: string
          _latitude: number
          _longitude: number
          _region: string
          _user_agent: string
          _vpn_provider: string
        }
        Returns: string
      }
      is_admin_created_user: { Args: { _uid: string }; Returns: boolean }
      is_blacklisted: {
        Args: { _email: string; _ip: string }
        Returns: boolean
      }
      is_business_open: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_fan_zone_member: { Args: { _user: string }; Returns: boolean }
      is_forum_moderator: {
        Args: { _board: string; _user: string }
        Returns: boolean
      }
      is_order_participant: {
        Args: { _order_id: string; _user_id: string }
        Returns: boolean
      }
      is_owner_management_category: {
        Args: { _category_id: string }
        Returns: boolean
      }
      is_sales_ticket: { Args: { _ticket_id: string }; Returns: boolean }
      is_user_dnd: { Args: { _user_id: string }; Returns: boolean }
      issue_manual_player_customer: {
        Args: {
          _admin: string
          _email: string
          _expires: string
          _manual: string
          _name: string
          _username: string
        }
        Returns: {
          id: string
          number: number
        }[]
      }
      issue_offsite_player_customer: {
        Args: {
          _admin: string
          _email: string
          _expires: string
          _name: string
          _username: string
        }
        Returns: {
          id: string
          number: number
        }[]
      }
      issue_ticket_setup_code: { Args: { _ticket_id: string }; Returns: string }
      job_application_id_for: {
        Args: { _password: string; _token: string }
        Returns: string
      }
      list_content_reports: {
        Args: { _status?: string }
        Returns: {
          created_at: string
          id: string
          kind: string
          notes: string
          reason: string
          reporter_id: string
          reporter_name: string
          reviewed_at: string
          reviewed_by: string
          status: string
          target_author_id: string
          target_author_name: string
          target_id: string
          target_preview: string
        }[]
      }
      list_fan_zone_approved_members: {
        Args: Record<PropertyKey, never>
        Returns: {
          decided_at: string
          fan_alias: string
          fan_avatar_url: string
          requested_at: string
          status: string
          user_id: string
        }[]
      }
      list_my_fan_blocks: {
        Args: Record<PropertyKey, never>
        Returns: {
          blocked_id: string
          created_at: string
          fan_alias: string
          fan_avatar_url: string
        }[]
      }
      list_my_fan_dm_threads: {
        Args: Record<PropertyKey, never>
        Returns: {
          last_body: string
          last_message_at: string
          last_sender_id: string
          other_alias: string
          other_avatar: string
          other_user_id: string
          thread_id: string
          unread: boolean
        }[]
      }
      login_player_numbers: {
        Args: { _owner: string }
        Returns: {
          credential_id: string
          login: string
          number: number
        }[]
      }
      manual_credentials_for_email: { Args: { p_email: string }; Returns: Json }
      manual_credentials_set_checkout_pin: {
        Args: {
          p_email_key: string
          p_password: string
          p_pin_hash: string
          p_pin_salt: string
          p_token: string
        }
        Returns: boolean
      }
      manual_credentials_throttle: {
        Args: { p_key: string; p_limit: number }
        Returns: boolean
      }
      manual_credentials_verify: {
        Args: {
          p_code_hash: string
          p_email_key: string
          p_session_hash: string
        }
        Returns: boolean
      }
      manual_credentials_verify_pin: {
        Args: {
          p_app_login?: string
          p_app_password?: string
          p_code_hash: string
          p_email: string
          p_email_key: string
          p_pin_hash: string
          p_pin_salt: string
          p_session_hash: string
        }
        Returns: string
      }
      mark_fan_dm_thread_read: { Args: { _thread: string }; Returns: undefined }
      mark_new_content_section_read: {
        Args: { _section: string; _through: string }
        Returns: undefined
      }
      mark_order_paid: {
        Args: { p_order_id: string; p_transaction_id?: string }
        Returns: Json
      }
      member_app_logins: {
        Args: { _user_id: string }
        Returns: {
          account_number: number
          account_type: string
          app_login_name: string
          expiry_at: string
          id: string
        }[]
      }
      merge_manual_customer_into: { Args: { p_user: string }; Returns: number }
      mute_user: {
        Args: { _duration_seconds: number; _reason?: string; _user_id: string }
        Returns: string
      }
      my_account_profiles: {
        Args: Record<PropertyKey, never>
        Returns: {
          account_number: number
          account_type: string
          app_login_name: string
          expiry_at: string
          id: string
          player_number: number
        }[]
      }
      my_player_login_requests: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          current_login: string
          device_id: string
          device_name: string
          id: string
          platform: string
        }[]
      }
      my_profile_access: { Args: Record<PropertyKey, never>; Returns: Json }
      my_referral_credit: { Args: Record<PropertyKey, never>; Returns: number }
      next_free_customer_number: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      order_subscription_months: {
        Args: { p_order_id: string }
        Returns: number
      }
      owner_login_credential: {
        Args: { _login: string; _owner: string }
        Returns: string
      }
      package_item_months: { Args: { p_name: string }; Returns: number }
      player_buffer_diagnostics: {
        Args: { _dazn?: boolean; _from?: string; _hours?: number; _to?: string }
        Returns: {
          advert_switches: number
          content_name: string
          decoders: string
          devices: number
          event_name: string
          kind: string
          last_at: string
          network_drops: number
          provider_cuts: number
          reconnects: number
          stalls: number
          stream_formats: string
          swapped_away: number
          total_stall_seconds: number
        }[]
      }
      player_buffer_summary:
        | {
            Args: { _from: string; _to: string }
            Returns: {
              advert_switches: number
              content_name: string
              devices: number
              kind: string
              last_at: string
              network_drops: number
              provider_cuts: number
              reconnects: number
              stalls: number
              total_stall_seconds: number
            }[]
          }
        | {
            Args: { _hours: number }
            Returns: {
              advert_switches: number
              content_name: string
              devices: number
              kind: string
              last_at: string
              network_drops: number
              provider_cuts: number
              reconnects: number
              stalls: number
              total_stall_seconds: number
            }[]
          }
      player_buffer_years: {
        Args: Record<PropertyKey, never>
        Returns: number[]
      }
      player_cast_rating: {
        Args: { p_key: string; p_stars: number; p_voter: string }
        Returns: undefined
      }
      player_fault_channel_key: { Args: { _name: string }; Returns: string }
      player_login_connections: { Args: { p_login: string }; Returns: number }
      player_login_provider_password: {
        Args: { p_login: string }
        Returns: string
      }
      player_owner_saved_logins: {
        Args: Record<PropertyKey, never>
        Returns: {
          account_number: number
          account_type: string
          app_login_name: string
          expiry_at: string
          id: string
          password: string
        }[]
      }
      player_section_allowed: { Args: { _section: string }; Returns: boolean }
      player_watch_member_breakdown: {
        Args: { _user: string }
        Returns: {
          kind: string
          seconds: number
        }[]
      }
      player_watch_members: {
        Args: Record<PropertyKey, never>
        Returns: {
          last_watched_at: string
          seconds: number
          user_id: string
          username: string
        }[]
      }
      player_watch_weekly: {
        Args: { _weeks: number }
        Returns: {
          devices: number
          hours: number
          kind: string
          week_start: string
        }[]
      }
      portal_credentials_for_user: {
        Args: { p_user_id: string }
        Returns: Json
      }
      portal_ensure_code: { Args: { p_user_id: string }; Returns: string }
      portal_issue_link: {
        Args: { p_token_hash: string; p_user_id: string }
        Returns: string
      }
      portal_issue_login_code: {
        Args: { p_code_hash: string; p_user_id: string }
        Returns: string
      }
      portal_redeem_link: {
        Args: { p_token_hash: string }
        Returns: {
          expires_at: string
          user_id: string
        }[]
      }
      portal_verify_login_code: {
        Args: { p_code_hash: string; p_user_id: string }
        Returns: string
      }
      portal_verify_pin: {
        Args: { p_email_key: string; p_pin_hash: string; p_pin_salt: string }
        Returns: string
      }
      post_job_application_message: {
        Args: { _body: string; _token: string }
        Returns: string
      }
      post_job_application_message_secure: {
        Args: { _body: string; _password: string; _token: string }
        Returns: string
      }
      profile_auth_session_id: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      prune_sports_blog_body: {
        Args: { _body: string; _expected_body?: string; _id: string }
        Returns: boolean
      }
      prune_sports_blog_fixture_cards: {
        Args: { _cards: Json; _expected: Json; _id: string }
        Returns: boolean
      }
      purge_player_connection_log: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      purge_player_customer_daily_stats: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      purge_user_data: { Args: { _uid: string }; Returns: undefined }
      queue_shift_phone_alerts: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      reassign_ticket: {
        Args: { _ticket_id: string; _to_user: string }
        Returns: undefined
      }
      record_admin_unlock_failure: {
        Args: Record<PropertyKey, never>
        Returns: Json
      }
      record_player_connection_session: {
        Args: {
          _device: string
          _kind: string
          _login: string
          _ping: number
          _speed: number
          _started: string
          _title: string
          _user: string
        }
        Returns: undefined
      }
      record_player_watch_activity: {
        Args: {
          _category: string
          _device: string
          _ended: string
          _kind: string
          _platform: string
          _seconds: number
          _started: string
          _title: string
          _user: string
        }
        Returns: undefined
      }
      record_player_watch_speed: {
        Args: {
          _bitrate: number
          _device: string
          _kind: string
          _speed: number
          _title: string
          _user: string
        }
        Returns: undefined
      }
      redeem_invite: { Args: { p_code: string }; Returns: Json }
      redeem_order_enabler_code: {
        Args: { _code_hash: string; _order_id: string }
        Returns: string
      }
      redeem_ticket_enabler_code: {
        Args: { _code: string; _ticket_id: string }
        Returns: string
      }
      referral_credit_balance: { Args: { p_user: string }; Returns: number }
      referral_credit_for_package: { Args: { p_name: string }; Returns: number }
      referral_reward_cutoff: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      referral_reward_eligible: {
        Args: { p_order_id: string }
        Returns: boolean
      }
      referral_reward_referrer_excluded: {
        Args: { p_referrer_name: string; p_referrer_user_id: string }
        Returns: boolean
      }
      refresh_demo_account_data: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      release_checkout_payment_lock: {
        Args: { p_order: string }
        Returns: undefined
      }
      reopen_own_ticket: { Args: { _ticket_id: string }; Returns: boolean }
      replace_discord_import_queue_item_with_split: {
        Args: { p_original_id: string; p_rows: Json }
        Returns: number
      }
      reprice_customer_order: {
        Args: { p_order_id: string }
        Returns: undefined
      }
      request_enabler_connection: {
        Args: { _id: string; _kind: string }
        Returns: string
      }
      request_epg_feeds: { Args: { p_codes: string[] }; Returns: number }
      request_my_order_password: {
        Args: { p_order_id: string }
        Returns: boolean
      }
      request_ticket_admin_help: {
        Args: { _ticket_id: string }
        Returns: number
      }
      request_ticket_enabler_connection: {
        Args: { _ticket_id: string }
        Returns: string
      }
      request_ticket_screen_share: {
        Args: { _code: string; _ticket_id: string }
        Returns: string
      }
      reset_job_application_password: { Args: { _id: string }; Returns: string }
      reset_ticket_remote_setup: {
        Args: { _ticket_id: string }
        Returns: undefined
      }
      resolve_content_report: {
        Args: { _id: string; _notes?: string; _status: string }
        Returns: undefined
      }
      restore_app_credentials_from_backup: {
        Args: { p_mode?: string; p_snapshot: Json }
        Returns: Json
      }
      restore_profile_staff_scope: {
        Args: { _credential: string; _owner: string; _session: string }
        Returns: boolean
      }
      revoke_account_enabler_pins: {
        Args: { _user_id: string }
        Returns: undefined
      }
      revoke_all_expired_subscriber_roles: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      revoke_expired_subscriber_role: {
        Args: { _user_id: string }
        Returns: boolean
      }
      rota_day_closed: {
        Args: { _date: string; _now?: string }
        Returns: boolean
      }
      save_staff_record: {
        Args: { _join_date: string; _leave_date?: string; _user_id: string }
        Returns: undefined
      }
      save_ticket_remote_setup: {
        Args: { _device: string; _steps: number[]; _ticket_id: string }
        Returns: undefined
      }
      select_customer_profile: { Args: { _credential: string }; Returns: Json }
      sensitive_gate_open: { Args: { p_gate: string }; Returns: boolean }
      set_my_fan_alias: {
        Args: { _alias: string; _avatar: string }
        Returns: undefined
      }
      set_my_fan_profile: {
        Args: {
          _alias: string
          _avatar: string
          _bio: string
          _fav_player: string
          _matchday_memory: string
          _supporter_since: number
        }
        Returns: undefined
      }
      set_player_device_room: {
        Args: { _device_id: string; _room: string }
        Returns: undefined
      }
      sports_blogs_clear_expired: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      sports_guide_unread_count: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      staff_checkout_order_details: {
        Args: { p_order_id: string }
        Returns: Json
      }
      staff_checkout_order_summary: {
        Args: { p_order_id?: string }
        Returns: {
          completed_at: string
          created_at: string
          customer_type: string
          existing_username: string
          id: string
          manual_pay_method: string
          order_ref: string
          paid_at: string
          shipping_name: string
          status: string
          total_cents: number
        }[]
      }
      staff_create_credential:
        | {
            Args: {
              p_account_type?: string
              p_login_name: string
              p_months: number
              p_owner_id: string
              p_password: string
            }
            Returns: {
              account_number: number
              credential_id: string
              expiry_at: string
            }[]
          }
        | {
            Args: {
              p_account_type?: string
              p_login_name: string
              p_months: number
              p_order_id?: string
              p_owner_id: string
              p_password: string
            }
            Returns: {
              account_number: number
              credential_id: string
              expiry_at: string
            }[]
          }
      staff_create_credential_with_expiry:
        | {
            Args: {
              p_account_type?: string
              p_expiry: string
              p_login_name: string
              p_owner_id: string
              p_password: string
            }
            Returns: {
              account_number: number
              credential_id: string
              expiry_at: string
            }[]
          }
        | {
            Args: {
              p_account_type?: string
              p_expiry: string
              p_login_name: string
              p_order_id?: string
              p_owner_id: string
              p_password: string
            }
            Returns: {
              account_number: number
              credential_id: string
              expiry_at: string
            }[]
          }
      staff_decide_player_login: {
        Args: { p_approve: boolean; p_id: string }
        Returns: string
      }
      staff_default_nameplate_for_user: {
        Args: { _gender?: string; _user_id: string }
        Returns: string
      }
      staff_extend_credential:
        | {
            Args: {
              p_account_type?: string
              p_credential_id: string
              p_months: number
            }
            Returns: string
          }
        | {
            Args: {
              p_account_type?: string
              p_credential_id: string
              p_months: number
              p_order_id?: string
            }
            Returns: string
          }
      staff_manual_order_previous_login: {
        Args: { p_order_id: string }
        Returns: {
          account_type: string
          app_login_name: string
          expiry_at: string
          password: string
        }[]
      }
      staff_nameplate_for_role:
        | {
            Args: { _role: Database["public"]["Enums"]["app_role"] }
            Returns: string
          }
        | {
            Args: {
              _gender?: string
              _role: Database["public"]["Enums"]["app_role"]
            }
            Returns: string
          }
      staff_nameplate_is_default: {
        Args: { _nameplate_id: string }
        Returns: boolean
      }
      staff_notification_started_at: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      staff_order_linked_renewal_account: {
        Args: { p_order_id: string }
        Returns: Json
      }
      staff_pin_check: {
        Args: { p_pin: string; p_user: string }
        Returns: boolean
      }
      staff_pin_reveal: { Args: { p_user: string }; Returns: string }
      staff_pin_set: {
        Args: { p_by: string; p_pin: string; p_user: string }
        Returns: undefined
      }
      staff_player_login_requests: {
        Args: Record<PropertyKey, never>
        Returns: {
          account_number: number
          created_at: string
          customer_name: string
          device_id: string
          device_name: string
          has_email: boolean
          id: string
          platform: string
        }[]
      }
      staff_set_order_credential_expiry: {
        Args: { p_credential_id: string; p_expiry: string; p_order_id: string }
        Returns: string
      }
      staff_stash_order_credential: {
        Args: {
          p_account_type?: string
          p_login_name: string
          p_months: number
          p_order_id: string
          p_password: string
        }
        Returns: string
      }
      staff_stash_order_credential_with_expiry: {
        Args: {
          p_account_type?: string
          p_expiry: string
          p_login_name: string
          p_order_id: string
          p_password: string
        }
        Returns: string
      }
      staff_ticket_scope_allowed: {
        Args: { _category_id: string; _order_id: string }
        Returns: boolean
      }
      submit_appeal: { Args: { p_reason: string }; Returns: Json }
      submit_content_report: {
        Args: { _kind: string; _reason: string; _target: string }
        Returns: string
      }
      submit_staff_job_application: {
        Args: {
          _availability: string
          _consent: boolean
          _email: string
          _experience: string
          _full_name: string
          _motivation: string
          _phone: string
          _vacancy_id: string
          _zone: string
        }
        Returns: string
      }
      submit_staff_job_application_v2: {
        Args: {
          _availability: string
          _consent: boolean
          _email: string
          _experience: string
          _full_name: string
          _motivation: string
          _phone: string
          _vacancy_id: string
          _zone: string
        }
        Returns: string
      }
      submit_staff_job_application_v3: {
        Args: {
          _availability: string
          _consent: boolean
          _email: string
          _experience: string
          _full_name: string
          _motivation: string
          _phone: string
          _vacancy_id: string
          _zone: string
        }
        Returns: Json
      }
      switch_player_vpn_here: {
        Args: {
          p_number?: number
          p_owner: string
          p_source?: string
          p_target: string
        }
        Returns: Json
      }
      sync_subscriber_roles_from_credentials: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      talk_channel_member_directory: {
        Args: Record<PropertyKey, never>
        Returns: {
          avatar_url: string
          created_at: string
          custom_status: string
          display_name: string
          equipped_nameplate_id: string
          last_seen_at: string
          roles: Database["public"]["Enums"]["app_role"][]
          user_id: string
          username: string
        }[]
      }
      talk_channel_member_directory_for_channel: {
        Args: { _channel: string }
        Returns: {
          avatar_url: string
          created_at: string
          custom_status: string
          display_name: string
          equipped_nameplate_id: string
          last_seen_at: string
          roles: Database["public"]["Enums"]["app_role"][]
          user_id: string
          username: string
        }[]
      }
      talk_content_episodes: {
        Args: { _episodes: Json; _id: string }
        Returns: number
      }
      talk_content_ingest: {
        Args: { _baseline: boolean; _kind: string; _rows: Json }
        Returns: number
      }
      ticket_screen_share_state: { Args: { _ticket_id: string }; Returns: Json }
      touch_tv_session: { Args: { _id: string }; Returns: undefined }
      transfer_player_vpn: {
        Args: { p_owner: string; p_source?: string; p_target: string }
        Returns: Json
      }
      unmute_user: { Args: { _user_id: string }; Returns: boolean }
      unused_sports_fixture_card_paths: {
        Args: { _min_age?: string; _only?: string[] }
        Returns: string[]
      }
      upsert_my_signup_vpn: {
        Args: {
          _city: string
          _country: string
          _ip: string
          _is_proxy: boolean
          _is_vpn: boolean
          _isp: string
          _region: string
          _vpn_provider: string
          _vpn_raw: Json
        }
        Returns: undefined
      }
      user_qualifies_for_customer_nameplate: {
        Args: { _user_id: string }
        Returns: boolean
      }
      verify_app_transfer_pin: {
        Args: { _pin_hash: string; _transfer_id: string }
        Returns: string
      }
      verify_ticket_remote_setup: {
        Args: { _code: string; _ticket_id: string }
        Returns: boolean
      }
      vpn_credential_expiry: {
        Args: { p_credential: string }
        Returns: {
          expiry_at: string
          owner_id: string
        }[]
      }
      wc_calc_points: {
        Args: {
          ap: number
          as_: number
          hp: number
          hs: number
          pen_winner?: string
          pen_winner_pred?: string
        }
        Returns: number
      }
      wc_score_fixture: { Args: { _fixture_id: string }; Returns: undefined }
      wc_sync_live_scores: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      wc_team_matches: {
        Args: { api_name: string; db_name: string }
        Returns: boolean
      }
    }
    Enums: {
      app_role:
        | "admin"
        | "management"
        | "staff"
        | "moderator"
        | "member"
        | "pending"
        | "banned"
        | "subscriber"
        | "nonsubscriber"
        | "rejected"
        | "boro_fan_zone_moderator"
        | "_oro__an__one__ember"
        | "boro_fan_zone_member"
        | "guest"
      blacklist_kind: "email" | "ip"
      break_kind: "break" | "lunch" | "travel"
      fan_zone_status: "pending" | "approved" | "rejected" | "revoked"
      friendship_status: "pending" | "accepted"
      gate_status: "pending" | "approved" | "denied"
      incident_status:
        | "investigating"
        | "identified"
        | "monitoring"
        | "completed"
      order_status:
        | "pending"
        | "processing"
        | "shipped"
        | "completed"
        | "cancelled"
        | "paid"
      request_status: "pending" | "approved" | "denied"
      review_status: "pending" | "approved" | "rejected"
      slot_type: "shift" | "hourly"
      ticket_priority: "low" | "normal" | "high" | "urgent"
      ticket_status: "open" | "in_progress" | "waiting" | "resolved" | "closed"
      verification_status: "pending" | "verified" | "flagged"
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
    Enums: {
      app_role: [
        "admin",
        "management",
        "staff",
        "moderator",
        "member",
        "pending",
        "banned",
        "subscriber",
        "nonsubscriber",
        "rejected",
        "boro_fan_zone_moderator",
        "_oro__an__one__ember",
        "boro_fan_zone_member",
        "guest",
      ],
      blacklist_kind: ["email", "ip"],
      break_kind: ["break", "lunch", "travel"],
      fan_zone_status: ["pending", "approved", "rejected", "revoked"],
      friendship_status: ["pending", "accepted"],
      gate_status: ["pending", "approved", "denied"],
      incident_status: [
        "investigating",
        "identified",
        "monitoring",
        "completed",
      ],
      order_status: [
        "pending",
        "processing",
        "shipped",
        "completed",
        "cancelled",
        "paid",
      ],
      request_status: ["pending", "approved", "denied"],
      review_status: ["pending", "approved", "rejected"],
      slot_type: ["shift", "hourly"],
      ticket_priority: ["low", "normal", "high", "urgent"],
      ticket_status: ["open", "in_progress", "waiting", "resolved", "closed"],
      verification_status: ["pending", "verified", "flagged"],
    },
  },
} as const
