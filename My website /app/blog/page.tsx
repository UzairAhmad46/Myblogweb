import Link from "next/link"
import { Calendar, Clock, Search, Tag } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { createClient } from "@/lib/supabase/server"
import type { Blog } from "@/lib/types"

async function getBlogs(searchQuery?: string, tag?: string): Promise<Blog[]> {
  const supabase = await createClient()
  
  let query = supabase
    .from('blogs')
    .select('*, author:profiles(*)')
    .eq('published', true)
    .order('created_at', { ascending: false })

  if (searchQuery) {
    query = query.or(`title.ilike.%${searchQuery}%,content.ilike.%${searchQuery}%,excerpt.ilike.%${searchQuery}%`)
  }

  if (tag) {
    query = query.contains('tags', [tag])
  }

  const { data } = await query
  return data || []
}

async function getAllTags(): Promise<string[]> {
  const supabase = await createClient()
  const { data } = await supabase
    .from('blogs')
    .select('tags')
    .eq('published', true)
  
  const allTags = data?.flatMap(blog => blog.tags) || []
  return [...new Set(allTags)].sort()
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })
}

export default async function BlogPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; tag?: string }>
}) {
  const params = await searchParams
  const [blogs, allTags] = await Promise.all([
    getBlogs(params.q, params.tag),
    getAllTags(),
  ])

  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      
      <main className="flex-1">
        {/* Header */}
        <section className="border-b bg-secondary/30 py-12 md:py-16">
          <div className="container mx-auto px-4">
            <div className="max-w-2xl">
              <h1 className="text-3xl md:text-4xl font-bold mb-4">Blog</h1>
              <p className="text-lg text-muted-foreground">
                Thoughts, tutorials, and insights on software development, coding best practices, and technology.
              </p>
            </div>
          </div>
        </section>

        <section className="py-8 md:py-12">
          <div className="container mx-auto px-4">
            <div className="flex flex-col lg:flex-row gap-8">
              {/* Sidebar */}
              <aside className="lg:w-64 space-y-6">
                {/* Search */}
                <form action="/blog" method="GET">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      name="q"
                      placeholder="Search articles..."
                      defaultValue={params.q || ''}
                      className="pl-10"
                    />
                  </div>
                </form>

                {/* Tags */}
                {allTags.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="font-semibold flex items-center gap-2">
                      <Tag className="h-4 w-4" />
                      Tags
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      <Link href="/blog">
                        <Badge 
                          variant={!params.tag ? "default" : "secondary"}
                          className="cursor-pointer"
                        >
                          All
                        </Badge>
                      </Link>
                      {allTags.map((tag) => (
                        <Link key={tag} href={`/blog?tag=${encodeURIComponent(tag)}`}>
                          <Badge 
                            variant={params.tag === tag ? "default" : "secondary"}
                            className="cursor-pointer"
                          >
                            {tag}
                          </Badge>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </aside>

              {/* Blog List */}
              <div className="flex-1">
                {params.q && (
                  <div className="mb-6">
                    <p className="text-muted-foreground">
                      Showing results for &ldquo;{params.q}&rdquo;
                    </p>
                  </div>
                )}

                {blogs.length > 0 ? (
                  <div className="space-y-6">
                    {blogs.map((blog) => (
                      <Link key={blog.id} href={`/blog/${blog.slug}`}>
                        <Card className="hover:shadow-lg transition-shadow group overflow-hidden">
                          <div className="flex flex-col md:flex-row">
                            {blog.cover_image && (
                              <div className="md:w-72 aspect-video md:aspect-auto flex-shrink-0">
                                <img
                                  src={blog.cover_image}
                                  alt={blog.title}
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                />
                              </div>
                            )}
                            <div className="flex-1">
                              <CardHeader>
                                <div className="flex flex-wrap gap-2 mb-2">
                                  {blog.tags.slice(0, 4).map((tag) => (
                                    <Badge key={tag} variant="secondary" className="text-xs">
                                      {tag}
                                    </Badge>
                                  ))}
                                </div>
                                <CardTitle className="text-xl group-hover:text-primary transition-colors">
                                  {blog.title}
                                </CardTitle>
                                <CardDescription className="line-clamp-2 mt-2">
                                  {blog.excerpt}
                                </CardDescription>
                              </CardHeader>
                              <CardContent>
                                <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                                  <span className="flex items-center gap-1">
                                    <Calendar className="h-4 w-4" />
                                    {formatDate(blog.created_at)}
                                  </span>
                                  <span className="flex items-center gap-1">
                                    <Clock className="h-4 w-4" />
                                    {blog.reading_time} min read
                                  </span>
                                  {blog.author && (
                                    <span>
                                      by {blog.author.full_name || blog.author.username}
                                    </span>
                                  )}
                                </div>
                              </CardContent>
                            </div>
                          </div>
                        </Card>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <Card className="p-12 text-center">
                    <Search className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                    <h3 className="text-lg font-semibold mb-2">No articles found</h3>
                    <p className="text-muted-foreground mb-4">
                      {params.q || params.tag 
                        ? "Try adjusting your search or filter"
                        : "Check back soon for new content!"}
                    </p>
                    {(params.q || params.tag) && (
                      <Link href="/blog">
                        <Button variant="outline">Clear filters</Button>
                      </Link>
                    )}
                  </Card>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}
