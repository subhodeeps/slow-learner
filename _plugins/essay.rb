# frozen_string_literal: true

# Reads an essay the way writings/templates/nyrb.lua does, so the same Markdown
# builds both the PDF and the web page:
#   - the level-one heading becomes the title
#   - the first standalone image, with its italic caption, becomes the hero
#   - the first word gets a drop initial and small capitals
#   - the last paragraph gets the closing square
#   - "## References" is split off into its own two-column section
# A file at pdf/<post-slug>.pdf is picked up as the PDF edition of that post.
module Review
  class EssayGenerator < Jekyll::Generator
    priority :high

    HERO = /^!\[([^\]]*)\]\(([^)\s]+)\)[ \t]*(?:\n\*(.+)\*[ \t]*)?$/
    CODE_OR_MATH = /(```.*?```|`[^`\n]*`)|(?<![\\$])\$(?=[^\s$])([^$\n]*?[^\s$\\])\$(?![\d$])/m

    def generate(site)
      base = site.config["baseurl"].to_s
      site.posts.docs.each do |doc|
        prepare(doc, base)
        pdf = "pdf/#{doc.data["slug"]}.pdf"
        doc.data["pdf"] ||= "/#{pdf}" if File.file?(site.in_source_dir(pdf))
      end
    end

    private

    def prepare(doc, base)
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
        alt, src, caption = Regexp.last_match.captures
        src = "#{base}/#{src}" unless src.match?(%r{\A(?:https?:)?/})
        doc.data["hero"] = { "src" => src, "alt" => alt, "caption" => caption }
        ""
      end
      # The photograph moves to the first page, so it is now above, not below.
      text = text.gsub(/(\]\([^)\s]+\)) below,/, '\1 above,') if doc.data["hero"]
      text = text.gsub("](images/", "](#{base}/images/")

      doc.content = end_mark(initial(text.strip))
      doc.data["excerpt"] = Jekyll::Excerpt.new(doc) if doc.generate_excerpt?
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
