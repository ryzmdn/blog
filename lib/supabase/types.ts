export type PostStatus = "draft" | "published" | "scheduled";

export interface AuthorRow {
  id: string;
  name: string;
  position: string;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface AuthorInsert {
  id?: string;
  name: string;
  position: string;
  avatar_url?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface AuthorUpdate {
  id?: string;
  name?: string;
  position?: string;
  avatar_url?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface PostRow {
  id: string;
  slug: string;
  title: string;
  description: string;
  content_markdown: string;
  thumbnail_url: string | null;
  status: PostStatus;
  published_at: string | null;
  featured: boolean;
  tags: string[];
  read_time: number;
  views: number;
  author_id: string | null;
  created_at: string;
  updated_at: string;
  search_vector?: unknown;
}

export interface PostInsert {
  id?: string;
  slug: string;
  title: string;
  description?: string;
  content_markdown?: string;
  thumbnail_url?: string | null;
  status?: PostStatus;
  published_at?: string | null;
  featured?: boolean;
  tags?: string[];
  read_time?: number;
  views?: number;
  author_id?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface PostUpdate {
  id?: string;
  slug?: string;
  title?: string;
  description?: string;
  content_markdown?: string;
  thumbnail_url?: string | null;
  status?: PostStatus;
  published_at?: string | null;
  featured?: boolean;
  tags?: string[];
  read_time?: number;
  views?: number;
  author_id?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface Database {
  public: {
    Tables: {
      authors: {
        Row: AuthorRow;
        Insert: AuthorInsert;
        Update: AuthorUpdate;
        Relationships: [];
      };
      posts: {
        Row: PostRow;
        Insert: PostInsert;
        Update: PostUpdate;
        Relationships: [
          {
            foreignKeyName: "posts_author_id_fkey";
            columns: ["author_id"];
            isOneToOne: false;
            referencedRelation: "authors";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: Record<string, never>;
    Functions: {
      increment_view: {
        Args: {
          post_id: string;
        };
        Returns: number | null;
      };
      search_posts: {
        Args: {
          search_query: string;
        };
        Returns: PostRow[];
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
