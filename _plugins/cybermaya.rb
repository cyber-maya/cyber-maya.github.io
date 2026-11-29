# frozen_string_literal: true

# CyberMaya site generator.
# Builds the paginated home page, tag pages and category pages, and stamps each
# post with the date it was last changed in git. Runs automatically on every build.

require "open3"
require "time"

module CyberMaya
  def self.slug(name)
    Jekyll::Utils.slugify(name.to_s)
  end

  def self.virtual_page(site, dir, layout, data)
    page = Jekyll::PageWithoutAFile.new(site, site.source, dir, "index.html")
    page.content = ""
    page.data.merge!("layout" => layout, "sitemap" => true).merge!(data)
    page
  end

  class Generator < Jekyll::Generator
    safe true
    priority :low

    def generate(site)
      posts = site.posts.docs.sort_by { |p| -p.date.to_i }
      paginate_home(site, posts)
      build_groups(site, posts, "tags", "tag")
      build_groups(site, posts, "categories", "category")
    end

    private

    def paginate_home(site, posts)
      index = site.pages.find { |p| p.url == "/" }
      return unless index

      per = (site.config["per_page"] || 12).to_i
      # Page 1 shows a featured post plus a full grid, so it lists one extra.
      first = posts.first(per + 1)
      rest = posts.drop(per + 1).each_slice(per).to_a
      pages = [first] + rest
      total = pages.size
      url_for = ->(n) { n == 1 ? "/" : "/page#{n}/" }

      pages.each_with_index do |chunk, i|
        n = i + 1
        pager = {
          "page" => n, "total_pages" => total, "posts" => chunk,
          "previous_url" => (n > 1 ? url_for.call(n - 1) : nil),
          "next_url" => (n < total ? url_for.call(n + 1) : nil),
          "urls" => (1..total).map { |k| url_for.call(k) }
        }
        if n == 1
          index.data["pager"] = pager
        else
          page = Jekyll::PageWithoutAFile.new(site, site.source, "page#{n}", "index.html")
          page.content = index.content
          page.data.merge!(index.data).merge!("pager" => pager, "title" => "Page #{n}", "sitemap" => false)
          site.pages << page
        end
      end
    end

    def build_groups(site, posts, key, kind)
      groups = Hash.new { |h, k| h[k] = [] }
      posts.each do |post|
        Array(post.data[key]).flatten.compact.uniq.each { |name| groups[name.to_s.strip] << post }
      end
      list = groups.map do |name, items|
        { "name" => name, "slug" => CyberMaya.slug(name), "url" => "/#{key}/#{CyberMaya.slug(name)}/",
          "size" => items.size, "posts" => items }
      end
      # Merge names that slugify to the same URL (e.g. "Cyber Security" and "cyber security").
      list = list.group_by { |g| g["slug"] }.map do |_slug, gs|
        merged = gs.max_by { |g| g["size"] }.dup
        merged["posts"] = gs.flat_map { |g| g["posts"] }.uniq.sort_by { |p| -p.date.to_i }
        merged["size"] = merged["posts"].size
        merged
      end
      list.sort_by! { |g| g["name"].downcase }
      site.data["cm_#{key}"] = list
      list.each do |g|
        site.pages << CyberMaya.virtual_page(site, "#{key}/#{g['slug']}", "taxonomy",
          "title" => g["name"], "kind" => kind, "group" => g)
      end
    end
  end

  # Last-modified date from git history (used for "Updated" and the sitemap).
  Jekyll::Hooks.register :posts, :post_init do |post|
    next if post.data.key?("last_modified_at")

    out, status = Open3.capture2("git", "log", "--format=%ad", "--date=iso", "-1", "--", post.path)
    commits, = Open3.capture2("git", "rev-list", "--count", "HEAD", "--", post.path)
    next unless status.success? && commits.to_i > 1 && !out.strip.empty?

    post.data["last_modified_at"] = Time.parse(out.strip)
  rescue StandardError
    nil
  end

  # Posts live at /posts/<name>/, so "./assets/..." image paths written relative to the
  # site root would break. Point them at the site root instead.
  Jekyll::Hooks.register :posts, :post_convert do |post|
    post.content = post.content.gsub(/(src|href)=(["'])\.\/assets\//, '\\1=\\2/assets/')
  end

  module Filters
    # {{ "Cyber Security" | cm_slug }} -> "cyber-security"
    def cm_slug(input)
      CyberMaya.slug(input)
    end

    # Plain-text summary of a post body, skipping headings and stray meta tags.
    def cm_excerpt(input, length = 200)
      text = input.to_s
        .gsub(/<!--.*?-->/m, " ")
        .gsub(%r{<(title|script|style|h[1-6]|figure|pre)\b[^>]*>.*?</\1>}mi, " ")
        .gsub(/<[^>]*>/, " ")
        .gsub(/\s+/, " ").strip
      return text if text.length <= length.to_i

      cut = text[0, length.to_i].sub(/\s+\S*\z/, "")
      "#{cut.sub(/[\s,.;:!?-]+\z/, '')}…"
    end

    # Minutes to read at ~220 words per minute.
    def reading_minutes(input)
      words = input.to_s.gsub(/<[^>]*>/, " ").split.size
      [(words / 220.0).ceil, 1].max
    end
  end
end

Liquid::Template.register_filter(CyberMaya::Filters)
