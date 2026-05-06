import Link from "next/link"
import { ArrowRight, BookOpen, Calendar, Clock, Users } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { createClient } from "@/lib/supabase/server"
import type { Blog, Post } from "@/lib/types"

async function getLatestBlogs(): Promise<Blog[]> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('blogs')
    .select('*, author:profiles(*)')
    .eq('published', true)
    .order('created_at', { ascending: false })
    .limit(3)
  
  return data || []
}

async function getRecentPosts(): Promise<Post[]> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('posts')
    .select('*, user:profiles(*)')
    .order('created_at', { ascending: false })
    .limit(4)
  
  return data || []
}

async function getStats() {
  const supabase = await createClient()
  
  const [blogCount, postCount, userCount] = await Promise.all([
    supabase.from('blogs').select('*', { count: 'exact', head: true }).eq('published', true),
    supabase.from('posts').select('*', { count: 'exact', head: true }),
    supabase.from('profiles').select('*', { count: 'exact', head: true }),
  ])

  return {
    blogs: blogCount.count || 0,
    posts: postCount.count || 0,
    users: userCount.count || 0,
  }
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export default async function HomePage() {
  const [blogs, posts, stats] = await Promise.all([
    getLatestBlogs(),
    getRecentPosts(),
    getStats(),
  ])

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      
      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b bg-gradient-to-b from-secondary/50 to-background">
          <div className="container mx-auto px-4 py-20 md:py-32">
            <div className="max-w-3xl mx-auto text-center space-y-6">
              <Badge variant="secondary" className="mb-4">
                Developer Blog & Social Platform
              </Badge>
              <h1 className="text-4xl md:text-6xl font-bold tracking-tight text-balance">
                Code, Connect, and{" "}
                <span className="text-primary">Create</span>
              </h1>
              <p className="text-lg md:text-xl text-muted-foreground leading-relaxed text-pretty max-w-2xl mx-auto">
                A coding blog and social platform by Uzair Ahmad. Share your ideas, discover great code, and connect with developers around the world.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4">
                <Link href="/blog">
                  <Button size="lg" className="gap-2 w-full sm:w-auto">
                    <BookOpen className="h-5 w-5" />
                    Read the Blog
                  </Button>
                </Link>
                <Link href="/auth/sign-up">
                  <Button size="lg" variant="outline" className="gap-2 w-full sm:w-auto">
                    Join the Community
                    <ArrowRight className="h-5 w-5" />
                  </Button>
                </Link>
              </div>
            </div>
          </div>
          
          {/* Decorative gradient */}
          <div className="absolute inset-0 -z-10 overflow-hidden">
            <div className="absolute left-1/2 top-0 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] rounded-full bg-primary/5 blur-3xl" />
          </div>
        </section>

        {/* Stats Section */}
        <section className="py-12 border-b">
          <div className="container mx-auto px-4">
            <div className="grid grid-cols-3 gap-4 max-w-2xl mx-auto">
              <div className="text-center">
                <div className="text-3xl md:text-4xl font-bold text-primary">{stats.blogs}</div>
                <div className="text-sm text-muted-foreground mt-1">Blog Posts</div>
              </div>
              <div className="text-center border-x">
                <div className="text-3xl md:text-4xl font-bold text-primary">{stats.posts}</div>
                <div className="text-sm text-muted-foreground mt-1">Social Posts</div>
              </div>
              <div className="text-center">
                <div className="text-3xl md:text-4xl font-bold text-primary">{stats.users}</div>
                <div className="text-sm text-muted-foreground mt-1">Members</div>
              </div>
            </div>
          </div>
        </section>

        {/* Latest Blog Posts */}
        <section className="py-16 md:py-24">
          <div className="container mx-auto px-4">
            <div className="flex items-center justify-between mb-10">
              <div>
                <h2 className="text-2xl md:text-3xl font-bold">Latest Articles</h2>
                <p className="text-muted-foreground mt-2">Thoughts on code, development, and technology</p>
              </div>
              <Link href="/blog">
                <Button variant="ghost" className="gap-2">
                  View all
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>

            {blogs.length > 0 ? (
              <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                {blogs.map((blog) => (
                  <Link key={blog.id} href={`/blog/${blog.slug}`}>
                    <Card className="h-full hover:shadow-lg transition-shadow group">
                      {blog.cover_image && (
                        <div className="aspect-video overflow-hidden rounded-t-lg">
                          <img
                            src={blog.cover_image}
                            alt={blog.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        </div>
                      )}
                      <CardHeader>
                        <div className="flex flex-wrap gap-2 mb-2">
                          {blog.tags.slice(0, 3).map((tag) => (
                            <Badge key={tag} variant="secondary" className="text-xs">
                              {tag}
                            </Badge>
                          ))}
                        </div>
                        <CardTitle className="line-clamp-2 group-hover:text-primary transition-colors">
                          {blog.title}
                        </CardTitle>
                        <CardDescription className="line-clamp-2">
                          {blog.excerpt}
                        </CardDescription>
                      </CardHeader>
                      <CardContent>
                        <div className="flex items-center gap-4 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Calendar className="h-4 w-4" />
                            {formatDate(blog.created_at)}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="h-4 w-4" />
                            {blog.reading_time} min read
                          </span>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            ) : (
              <Card className="p-12 text-center">
                <BookOpen className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">No articles yet</h3>
                <p className="text-muted-foreground">Check back soon for new content!</p>
              </Card>
            )}
          </div>
        </section>

        {/* Recent Social Posts */}
        <section className="py-16 md:py-24 bg-secondary/30 border-y">
          <div className="container mx-auto px-4">
            <div className="flex items-center justify-between mb-10">
              <div>
                <h2 className="text-2xl md:text-3xl font-bold">Community Feed</h2>
                <p className="text-muted-foreground mt-2">See what developers are sharing</p>
              </div>
              <Link href="/feed">
                <Button variant="ghost" className="gap-2">
                  View all
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>

            {posts.length > 0 ? (
              <div className="grid gap-4 md:grid-cols-2">
                {posts.map((post) => (
                  <Card key={post.id} className="hover:shadow-md transition-shadow">
                    <CardContent className="pt-6">
                      <div className="flex items-start gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary font-semibold flex-shrink-0">
                          {post.user?.username?.charAt(0).toUpperCase() || 'U'}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="font-medium truncate">
                              {post.user?.full_name || post.user?.username || 'Anonymous'}
                            </span>
                            <span className="text-muted-foreground text-sm">
                              @{post.user?.username}
                            </span>
                          </div>
                          <p className="text-sm text-muted-foreground line-clamp-3">
                            {post.content}
                          </p>
                          <div className="mt-2 text-xs text-muted-foreground">
                            {formatDate(post.created_at)}
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <Card className="p-12 text-center">
                <Users className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">No posts yet</h3>
                <p className="text-muted-foreground mb-4">Be the first to share something!</p>
                <Link href="/auth/sign-up">
                  <Button>Join the Community</Button>
                </Link>
              </Card>
            )}
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-16 md:py-24">
          <div className="container mx-auto px-4">
            <Card className="bg-primary text-primary-foreground">
              <CardContent className="py-12 md:py-16 text-center">
                <h2 className="text-2xl md:text-4xl font-bold mb-4 text-balance">
                  Ready to join the conversation?
                </h2>
                <p className="text-primary-foreground/80 mb-8 max-w-xl mx-auto text-pretty">
                  Create an account to share your thoughts, engage with other developers, and be part of the community.
                </p>
                <div className="flex flex-col sm:flex-row gap-4 justify-center">
                  <Link href="/auth/sign-up">
                    <Button size="lg" variant="secondary" className="gap-2 w-full sm:w-auto">
                      Get Started
                      <ArrowRight className="h-5 w-5" />
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}
