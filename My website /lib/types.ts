export type Profile = {
  id: string
  username: string
  full_name: string | null
  avatar_url: string | null
  bio: string | null
  is_admin: boolean
  created_at: string
  updated_at: string
}

export type Blog = {
  id: string
  title: string
  slug: string
  content: string
  excerpt: string | null
  cover_image: string | null
  tags: string[]
  reading_time: number
  published: boolean
  author_id: string
  created_at: string
  updated_at: string
  author?: Profile
}

export type Post = {
  id: string
  content: string
  media_urls: string[]
  media_types: string[]
  user_id: string
  created_at: string
  updated_at: string
  user?: Profile
  likes_count?: number
  comments_count?: number
  is_liked?: boolean
}

export type Like = {
  id: string
  user_id: string
  post_id: string
  created_at: string
}

export type Comment = {
  id: string
  content: string
  user_id: string
  post_id: string
  created_at: string
  user?: Profile
}

export type Notification = {
  id: string
  user_id: string
  type: 'like' | 'comment'
  actor_id: string
  post_id: string
  read: boolean
  created_at: string
  actor?: Profile
}
