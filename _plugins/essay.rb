# frozen_string_literal: true

require "cgi"

# Reads an essay the way writings/templates/nyrb.lua does, so the same Markdown
# builds both the PDF and the web page:
#   - the level-one heading becomes the title
#   - the first standalone image, with its italic caption, becomes the hero;
#     later ones become figures where they stand
#   - the first word gets a drop initial and small capitals
#   - the last paragraph gets the closing square
#   - "## References" is split off into its own two-column section
# A file at pdf/<post-slug>.pdf is picked up as the PDF edition of that post, and
# photo.avif beside photo.png is served in its place to browsers that can read it.
module Review
  class EssayGenerator < Jekyll::Generator
    priority :high

    HERO = /^!\[([^\]]*)\]\(([^)\s]+)\)(?:\{\.(wide|full)\})?[ \t]*(?:\n\*(.+)\*[ \t]*)?$/
    CODE_OR_MATH = /(```.*?```|`[^`\n]*`)|(?<![\\$])\$(?=[^\s$])([^$\n]*?[^\s$\\])\$(?![\d$])/m

    def generate(site)
      base = site.config["baseurl"].to_s
      site.posts.docs.each do |doc|
        prepare(doc, base, site)
        pdf = "pdf/#{doc.data["slug"]}.pdf"
        doc.data["pdf"] ||= "/#{pdf}" if File.file?(site.in_source_dir(pdf))
      end
    end

    private

    def prepare(doc, base, site)
      text = doc.content.gsub("\r\n", "\n")
      # kramdown writes inline maths with double dollars; pandoc uses single.
      text = text.gsub(CODE_OR_MATH) { Regexp.last_match(1) || "$$#{Regexp.last_match(2)}$$" }
      text = text.gsub("\\@", "@")
      doc.data["math"] = true if text.include?("$$")

      text = text.sub(/\A\s*# (.+?)[ \t]*(?:\n|\z)/) do
        doc.data["title"] = Regexp.last_match(1)
        ""
      end

      text, references = text.split(/^## References[ \t]*$/, 2)
      doc.data["references"] = references if references

      text = text.sub(HERO) do
        alt, src, _wide, caption = Regexp.last_match.captures
        light = src.sub(/\.\w+\z/, ".avif")
        light = nil unless light != src && File.file?(site.in_source_dir(light))
        width, height = png_size(site.in_source_dir(src))
        dark = night(site, src)
        doc.data["hero"] = { "src" => local(src, base), "alt" => alt, "caption" => caption,
                             "avif" => light && local(light, base), "night" => dark && local(dark, base),
                             "width" => width, "height" => height }
        ""
      end
      text = text.gsub(HERO) { figure(site, *Regexp.last_match.captures, base) }
      # The photograph moves to the first page, so it is now above, not below.
      text = text.gsub(/(\]\([^)\s]+\)) below,/, '\1 above,') if doc.data["hero"]
      text = text.gsub("](images/", "](#{base}/images/")

      doc.content = end_mark(initial(text.strip))
      doc.data["excerpt"] = Jekyll::Excerpt.new(doc) if doc.generate_excerpt?
    end

    def local(src, base)
      src.match?(%r{\A(?:https?:)?/}) ? src : "#{base}/#{src}"
    end

    def figure(site, alt, src, wide, caption, base)
      width, height = png_size(site.in_source_dir(src))
      dark = night(site, src)
      room = width && %( width="#{width}" height="#{height}")
      images = [[src, "for-day"], [dark, "for-night"]].select(&:first).map do |file, page|
        %(<img#{%( class="#{page}") if dark} src="#{local(file, base)}" alt="#{CGI.escapeHTML(alt)}"#{room}>)
      end.join
      note = caption && %(\n<figcaption markdown="span">#{caption}</figcaption>)
      %(<figure#{%( class="is-wide#{' is-full' if wide == 'full'}") if wide}>\n#{images}#{note}\n</figure>)
    end

    # images/name-night.png, if there is one, takes the place of images/name.png on the dark page.
    def night(site, src)
      dark = src.sub(/(\.\w+)\z/, '-night\1')
      dark if dark != src && File.file?(site.in_source_dir(dark))
    end

    # Width and height, so that the page keeps room for the photograph while it loads.
    def png_size(path)
      head = File.file?(path) ? File.binread(path, 24) : ""
      head.start_with?("\x89PNG".b) ? head[16, 8].unpack("N2") : nil
    end

    # Openings that start with a quotation mark, figure or markup are left plain.
    def initial(text)
      text.sub(/\A(\p{L})(\p{L}*)( \p{L}+)?/) do
        first, rest, following = Regexp.last_match.captures
        following = following.to_s
        lead, after = rest.length <= 1 ? [rest + following, ""] : [rest, following]
        %(<span class="initial initial-#{first.downcase}">#{first}</span>) +
          %(<span class="lead-in">#{lead}</span>#{after})
      end
    end

    def end_mark(text)
      blocks = text.split(/\n{2,}/)
      last = blocks.rindex { |b| !b.match?(/\A(?:\[\^|\{:|\s*$)/) }
      return text if last.nil? || blocks[last].match?(/\A(?:[>#|`~<]|[-*+] |\d+\. | {4})/)

      blocks[last] = blocks[last].rstrip + '&nbsp;<span class="endmark"></span>'
      blocks.join("\n\n")
    end
  end
end

# Gives each paragraph an address made of its opening words, for example
# #one-can-read-this-episode, which paragraphs.js turns into a link.
Jekyll::Hooks.register :posts, :post_convert do |post|
  taken = %w(main references) + post.content.scan(/\bid="([^"]+)"/).flatten
  post.content = post.content.gsub(%r{^<p>(.*?)</p>}m) do |paragraph|
    text = CGI.unescapeHTML(Regexp.last_match(1).gsub(%r{<sup.*?</sup>|<[^>]+>}m, ""))
    words = Jekyll::Utils.slugify(text.delete("'’").split.first(5).join(" "), :mode => "latin").to_s
    next paragraph if words.empty?

    id = words
    copies = 1
    id = "#{words}-#{copies += 1}" while taken.include?(id)
    taken << id
    paragraph.sub("<p>", %(<p id="#{id}">))
  end
end
