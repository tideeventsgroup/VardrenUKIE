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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      app_users: {
        Row: {
          created_at: string
          id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id: string
        }
        Update: {
          created_at?: string
          id?: string
        }
        Relationships: []
      }
      audit_events: {
        Row: {
          action: string
          actor_id: string | null
          id: string
          occurred_at: string
          organization_id: string
          reason: string | null
          record_id: string
          record_type: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          id?: string
          occurred_at?: string
          organization_id: string
          reason?: string | null
          record_id: string
          record_type: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          id?: string
          occurred_at?: string
          organization_id?: string
          reason?: string | null
          record_id?: string
          record_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "audit_events_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "audit_events_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      communication_reads: {
        Row: {
          channel_reference: string
          organization_id: string
          read_through: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          channel_reference: string
          organization_id: string
          read_through: string
          user_id: string
        }
        Update: {
          channel_reference?: string
          organization_id?: string
          read_through?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "communication_reads_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "communication_reads_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      document_versions: {
        Row: {
          archived_at: string
          document_id: string
          id: string
          organization_id: string
          reference: string
          snapshot: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          archived_at?: string
          document_id: string
          id?: string
          organization_id: string
          reference: string
          snapshot: NonNullable<Json>
        }
        Update: {
          archived_at?: string
          document_id?: string
          id?: string
          organization_id?: string
          reference?: string
          snapshot?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "document_versions_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "operational_records"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "document_versions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      emergency_alerts: {
        Row: {
          acknowledged_at: string | null
          acknowledged_by: string | null
          delivered_at: string
          id: string
          location: string | null
          officer_id: string
          organization_id: string
          site_id: string
        }
        ComputedFields: never
        Insert: {
          acknowledged_at?: string | null
          acknowledged_by?: string | null
          delivered_at?: string
          id?: string
          location?: string | null
          officer_id: string
          organization_id: string
          site_id: string
        }
        Update: {
          acknowledged_at?: string | null
          acknowledged_by?: string | null
          delivered_at?: string
          id?: string
          location?: string | null
          officer_id?: string
          organization_id?: string
          site_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "emergency_alerts_acknowledged_by_fkey"
            columns: ["acknowledged_by"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "emergency_alerts_officer_id_fkey"
            columns: ["officer_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "emergency_alerts_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "emergency_alerts_organization_id_site_id_fkey"
            columns: ["organization_id", "site_id"]
            isOneToOne: false
            referencedRelation: "sites"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      evidence_custody_events: {
        Row: {
          action: string
          actor_id: string
          evidence_id: string
          id: string
          occurred_at: string
          organization_id: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id: string
          evidence_id: string
          id?: string
          occurred_at?: string
          organization_id: string
        }
        Update: {
          action?: string
          actor_id?: string
          evidence_id?: string
          id?: string
          occurred_at?: string
          organization_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "evidence_custody_events_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "evidence_custody_events_organization_id_evidence_id_fkey"
            columns: ["organization_id", "evidence_id"]
            isOneToOne: false
            referencedRelation: "evidence_items"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "evidence_custody_events_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      evidence_items: {
        Row: {
          categories: string[]
          copy_type: string
          created_at: string
          id: string
          incident_id: string | null
          kind: string
          metadata: NonNullable<Json>
          organization_id: string
          owner_id: string
          reference: string
          retention: string | null
          sha256: string | null
          site_id: string
          size_bytes: number
          storage_path: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          categories?: string[]
          copy_type?: string
          created_at?: string
          id?: string
          incident_id?: string | null
          kind: string
          metadata?: NonNullable<Json>
          organization_id: string
          owner_id: string
          reference: string
          retention?: string | null
          sha256?: string | null
          site_id: string
          size_bytes?: number
          storage_path?: string | null
          title: string
        }
        Update: {
          categories?: string[]
          copy_type?: string
          created_at?: string
          id?: string
          incident_id?: string | null
          kind?: string
          metadata?: NonNullable<Json>
          organization_id?: string
          owner_id?: string
          reference?: string
          retention?: string | null
          sha256?: string | null
          site_id?: string
          size_bytes?: number
          storage_path?: string | null
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "evidence_items_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "evidence_items_organization_id_incident_id_fkey"
            columns: ["organization_id", "incident_id"]
            isOneToOne: false
            referencedRelation: "incidents"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "evidence_items_organization_id_site_id_fkey"
            columns: ["organization_id", "site_id"]
            isOneToOne: false
            referencedRelation: "sites"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "evidence_items_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      evidence_shares: {
        Row: {
          allow_download: boolean
          approved_by: string | null
          created_at: string
          evidence_id: string
          expires_at: string
          id: string
          organization_id: string
          police_force: string
          police_reference: string | null
          recipient: string
          requested_by: string
          revoked_at: string | null
          token_hash: string | null
        }
        ComputedFields: never
        Insert: {
          allow_download?: boolean
          approved_by?: string | null
          created_at?: string
          evidence_id: string
          expires_at: string
          id?: string
          organization_id: string
          police_force: string
          police_reference?: string | null
          recipient: string
          requested_by: string
          revoked_at?: string | null
          token_hash?: string | null
        }
        Update: {
          allow_download?: boolean
          approved_by?: string | null
          created_at?: string
          evidence_id?: string
          expires_at?: string
          id?: string
          organization_id?: string
          police_force?: string
          police_reference?: string | null
          recipient?: string
          requested_by?: string
          revoked_at?: string | null
          token_hash?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "evidence_shares_approved_by_fkey"
            columns: ["approved_by"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "evidence_shares_organization_id_evidence_id_fkey"
            columns: ["organization_id", "evidence_id"]
            isOneToOne: false
            referencedRelation: "evidence_items"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "evidence_shares_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "evidence_shares_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      form_submissions: {
        Row: {
          created_at: string
          id: string
          incident_id: string | null
          note: string | null
          organization_id: string
          reference: string
          site_id: string
          state: string
          submitted_by: string
          template_id: string
          title: string
          updated_at: string
          values: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          incident_id?: string | null
          note?: string | null
          organization_id: string
          reference: string
          site_id: string
          state?: string
          submitted_by: string
          template_id: string
          title: string
          updated_at?: string
          values?: NonNullable<Json>
        }
        Update: {
          created_at?: string
          id?: string
          incident_id?: string | null
          note?: string | null
          organization_id?: string
          reference?: string
          site_id?: string
          state?: string
          submitted_by?: string
          template_id?: string
          title?: string
          updated_at?: string
          values?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "form_submissions_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "form_submissions_organization_id_incident_id_fkey"
            columns: ["organization_id", "incident_id"]
            isOneToOne: false
            referencedRelation: "incidents"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "form_submissions_organization_id_site_id_fkey"
            columns: ["organization_id", "site_id"]
            isOneToOne: false
            referencedRelation: "sites"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "form_submissions_submitted_by_fkey"
            columns: ["submitted_by"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      incidents: {
        Row: {
          assigned_to: string | null
          category: string
          created_at: string
          description: string
          details: NonNullable<Json>
          id: string
          location: string
          occurred_at: string
          organization_id: string
          priority: string
          reference: string
          reported_by: string
          site_id: string
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          assigned_to?: string | null
          category: string
          created_at?: string
          description?: string
          details?: NonNullable<Json>
          id?: string
          location?: string
          occurred_at?: string
          organization_id: string
          priority?: string
          reference: string
          reported_by: string
          site_id: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          assigned_to?: string | null
          category?: string
          created_at?: string
          description?: string
          details?: NonNullable<Json>
          id?: string
          location?: string
          occurred_at?: string
          organization_id?: string
          priority?: string
          reference?: string
          reported_by?: string
          site_id?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "incidents_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "incidents_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "incidents_organization_id_site_id_fkey"
            columns: ["organization_id", "site_id"]
            isOneToOne: false
            referencedRelation: "sites"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "incidents_reported_by_fkey"
            columns: ["reported_by"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      notebook_entries: {
        Row: {
          amendments: NonNullable<Json>
          body: string
          created_at: string
          entry_type: string
          id: string
          incident_id: string | null
          location: string
          organization_id: string
          recorded_at: string
          recorded_by: string
          reference: string
          site_id: string
          state: string
        }
        ComputedFields: never
        Insert: {
          amendments?: NonNullable<Json>
          body: string
          created_at?: string
          entry_type?: string
          id?: string
          incident_id?: string | null
          location?: string
          organization_id: string
          recorded_at?: string
          recorded_by: string
          reference: string
          site_id: string
          state?: string
        }
        Update: {
          amendments?: NonNullable<Json>
          body?: string
          created_at?: string
          entry_type?: string
          id?: string
          incident_id?: string | null
          location?: string
          organization_id?: string
          recorded_at?: string
          recorded_by?: string
          reference?: string
          site_id?: string
          state?: string
        }
        Relationships: [
          {
            foreignKeyName: "notebook_entries_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notebook_entries_organization_id_incident_id_fkey"
            columns: ["organization_id", "incident_id"]
            isOneToOne: false
            referencedRelation: "incidents"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "notebook_entries_organization_id_site_id_fkey"
            columns: ["organization_id", "site_id"]
            isOneToOne: false
            referencedRelation: "sites"
            referencedColumns: ["organization_id", "id"]
          },
          {
            foreignKeyName: "notebook_entries_recorded_by_fkey"
            columns: ["recorded_by"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      operational_records: {
        Row: {
          created_at: string
          created_by: string
          id: string
          organization_id: string
          payload: NonNullable<Json>
          record_type: string
          reference: string
          site_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          id?: string
          organization_id: string
          payload?: NonNullable<Json>
          record_type: string
          reference: string
          site_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          organization_id?: string
          payload?: NonNullable<Json>
          record_type?: string
          reference?: string
          site_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "operational_records_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "operational_records_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "operational_records_organization_id_site_id_fkey"
            columns: ["organization_id", "site_id"]
            isOneToOne: false
            referencedRelation: "sites"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      organization_invites: {
        Row: {
          accepted_at: string | null
          accepted_by: string | null
          created_at: string
          email: string
          expires_at: string
          id: string
          organization_id: string
          requested_by: string
          revoked_at: string | null
          role_id: string
          site_ids: string[]
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          accepted_by?: string | null
          created_at?: string
          email: string
          expires_at: string
          id?: string
          organization_id: string
          requested_by: string
          revoked_at?: string | null
          role_id: string
          site_ids?: string[]
          token_hash: string
        }
        Update: {
          accepted_at?: string | null
          accepted_by?: string | null
          created_at?: string
          email?: string
          expires_at?: string
          id?: string
          organization_id?: string
          requested_by?: string
          revoked_at?: string | null
          role_id?: string
          site_ids?: string[]
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_invites_accepted_by_fkey"
            columns: ["accepted_by"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_invites_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_invites_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_members: {
        Row: {
          support_grant_id: string | null
          support_until: string | null
          capabilities: string[]
          created_at: string
          disabled: boolean
          organization_id: string
          qualifications: string[]
          role: string
          role_id: string | null
          site_ids: string[]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          support_grant_id?: string | null
          support_until?: string | null
          capabilities?: string[]
          created_at?: string
          disabled?: boolean
          organization_id: string
          qualifications?: string[]
          role?: string
          role_id?: string | null
          site_ids?: string[]
          user_id: string
        }
        Update: {
          support_grant_id?: string | null
          support_until?: string | null
          capabilities?: string[]
          created_at?: string
          disabled?: boolean
          organization_id?: string
          qualifications?: string[]
          role?: string
          role_id?: string | null
          site_ids?: string[]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_members_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_members_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      organization_settings: {
        Row: {
          organization_id: string
          revision: number
          settings: NonNullable<Json>
          updated_at: string
          updated_by: string
        }
        ComputedFields: never
        Insert: {
          organization_id: string
          revision?: number
          settings?: NonNullable<Json>
          updated_at?: string
          updated_by: string
        }
        Update: {
          organization_id?: string
          revision?: number
          settings?: NonNullable<Json>
          updated_at?: string
          updated_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "organization_settings_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "organization_settings_updated_by_fkey"
            columns: ["updated_by"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      organizations: {
        Row: {
          created_at: string
          created_by: string
          id: string
          name: string
          slug: string
          suspended_at: string | null
          suspended_by: string | null
          suspended_reason: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by: string
          id?: string
          name: string
          slug: string
          suspended_at?: string | null
          suspended_by?: string | null
          suspended_reason?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string
          id?: string
          name?: string
          slug?: string
          suspended_at?: string | null
          suspended_by?: string | null
          suspended_reason?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "organizations_created_by_fkey"
            columns: ["created_by"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          collar_number: string | null
          created_at: string
          full_name: string
          id: string
          qualifications: string[]
          sia_licence: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          collar_number?: string | null
          created_at?: string
          full_name?: string
          id: string
          qualifications?: string[]
          sia_licence?: string | null
          updated_at?: string
        }
        Update: {
          collar_number?: string | null
          created_at?: string
          full_name?: string
          id?: string
          qualifications?: string[]
          sia_licence?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_id_fkey"
            columns: ["id"]
            isOneToOne: true
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      retention_review_runs: {
        Row: {
          due_counts: NonNullable<Json>
          held_count: number
          organization_id: string
          reviewed_at: string
        }
        ComputedFields: never
        Insert: {
          due_counts?: NonNullable<Json>
          held_count?: number
          organization_id: string
          reviewed_at: string
        }
        Update: {
          due_counts?: NonNullable<Json>
          held_count?: number
          organization_id?: string
          reviewed_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "retention_review_runs_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: true
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      shifts: {
        Row: {
          created_at: string
          ends_at: string
          id: string
          officer_id: string
          organization_id: string
          site_id: string
          starts_at: string
          status: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          ends_at: string
          id?: string
          officer_id: string
          organization_id: string
          site_id: string
          starts_at: string
          status?: string
        }
        Update: {
          created_at?: string
          ends_at?: string
          id?: string
          officer_id?: string
          organization_id?: string
          site_id?: string
          starts_at?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "shifts_officer_id_fkey"
            columns: ["officer_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shifts_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "shifts_organization_id_site_id_fkey"
            columns: ["organization_id", "site_id"]
            isOneToOne: false
            referencedRelation: "sites"
            referencedColumns: ["organization_id", "id"]
          },
        ]
      }
      sites: {
        Row: {
          active: boolean
          address: string
          client: string
          code: string
          created_at: string
          environment: string
          id: string
          jurisdiction: string
          name: string
          organization_id: string
          region: string
          zones: string[]
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          address?: string
          client?: string
          code: string
          created_at?: string
          environment?: string
          id?: string
          jurisdiction?: string
          name: string
          organization_id: string
          region?: string
          zones?: string[]
        }
        Update: {
          active?: boolean
          address?: string
          client?: string
          code?: string
          created_at?: string
          environment?: string
          id?: string
          jurisdiction?: string
          name?: string
          organization_id?: string
          region?: string
          zones?: string[]
        }
        Relationships: [
          {
            foreignKeyName: "sites_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
        ]
      }
      statement_approvals: {
        Row: {
          created_at: string
          expires_at: string
          id: string
          organization_id: string
          rejection_reason: string | null
          requested_by: string
          responded_at: string | null
          signature: string | null
          signer_name: string | null
          snapshot: NonNullable<Json>
          snapshot_hash: string
          status: string
          submission_id: string
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          expires_at: string
          id?: string
          organization_id: string
          rejection_reason?: string | null
          requested_by: string
          responded_at?: string | null
          signature?: string | null
          signer_name?: string | null
          snapshot: NonNullable<Json>
          snapshot_hash: string
          status?: string
          submission_id: string
          token_hash: string
        }
        Update: {
          created_at?: string
          expires_at?: string
          id?: string
          organization_id?: string
          rejection_reason?: string | null
          requested_by?: string
          responded_at?: string | null
          signature?: string | null
          signer_name?: string | null
          snapshot?: NonNullable<Json>
          snapshot_hash?: string
          status?: string
          submission_id?: string
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "statement_approvals_organization_id_fkey"
            columns: ["organization_id"]
            isOneToOne: false
            referencedRelation: "organizations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "statement_approvals_requested_by_fkey"
            columns: ["requested_by"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "statement_approvals_submission_id_fkey"
            columns: ["submission_id"]
            isOneToOne: false
            referencedRelation: "operational_records"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_organization_invite: {
        Args: {
          p_email: string
          p_role: string
          p_token_hash: string
          p_user_id: string
        }
        Returns: string
      }
      can_access_operational_payload: {
        Args: { record_payload: Json; target_org: string; target_type: string }
        Returns: boolean
      }
      can_access_operational_record: {
        Args: { target_org: string; target_type: string }
        Returns: boolean
      }
      complete_statement_approval: {
        Args: {
          p_decision: string
          p_reason?: string
          p_signature?: string
          p_signer: string
          p_token_hash: string
        }
        Returns: string
      }
      create_message_attachment: {
        Args: {
          p_actor_id: string
          p_allow_restricted: boolean
          p_channel_ref: string
          p_organization_id: string
          p_payload: Json
          p_reference: string
        }
        Returns: Json
      }
      create_occurrence_entry: {
        Args: {
          p_actor_id: string
          p_organization_id: string
          p_request_id: string
          p_site_id: string
          p_text: string
          p_type: string
        }
        Returns: Json
      }
      create_uploaded_document: {
        Args: {
          p_actor_id: string
          p_organization_id: string
          p_payload: Json
          p_reference: string
          p_site_id: string
        }
        Returns: undefined
      }
      is_org_member: { Args: { target_org: string }; Returns: boolean }
      issue_statement_approval: {
        Args: {
          p_actor: string
          p_expires_at: string
          p_organization_id: string
          p_reference: string
          p_token_hash: string
        }
        Returns: string
      }
      mark_communication_read: {
        Args: {
          p_allow_restricted: boolean
          p_channel_reference: string
          p_organization_id: string
          p_through: string
          p_user_id: string
        }
        Returns: string
      }
      run_retention_reviews: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      update_organization_member: {
        Args: {
          p_actor: string
          p_disabled: boolean
          p_organization_id: string
          p_qualifications: string[]
          p_role: string
          p_role_id: string
          p_site_ids: string[]
          p_user_id: string
        }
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
