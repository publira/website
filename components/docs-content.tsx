import { evaluate } from "@mdx-js/mdx";
import remarkSugarHigh from "@sugar-high/remark";
import Image from "next/image";
import type { ComponentProps } from "react";
import { Fragment, jsx, jsxs } from "react/jsx-runtime";
import { lang } from "sugar-high/lang";

import { SectionLink } from "#components/section-link";
import { getRootLocale } from "#i18n/locale";
import type { Locale } from "#i18n/routing";
import { getMessages } from "#i18n/server";
import {
  docsSourceLocale,
  findPage,
  getCurrentVersion,
  getDocsMarkdown,
  getDocsTree,
  getDocsVersions,
  latestVersion,
  resolveDocsImage,
  resolveDocsUrl,
} from "#lib/docs";
import type { DocsTrees, DocsVersion } from "#lib/docs";
import { docsRehypePlugins, docsRemarkPlugins } from "#lib/docs-headings";

import {
  getText,
  headingClassNames,
  imageClassName,
  mdxComponents,
} from "../mdx-components";

interface MarkdownNode {
  children?: MarkdownNode[];
  data?: { hProperties?: { height?: number; width?: number } };
  identifier?: string;
  lang?: string | null;
  type: string;
  url?: string;
}

const visit = (node: MarkdownNode, visitor: (node: MarkdownNode) => void) => {
  visitor(node);

  for (const child of node.children ?? []) {
    visit(child, visitor);
  }
};

/**
 * Points the relative links and images of the page at `from` at the site, and
 * its links to the repository's files at the version's ref.
 */
const remarkDocsUrls =
  (locale: Locale, trees: DocsTrees, version: DocsVersion, from: string) =>
  () =>
  (root: MarkdownNode) =>
    visit(root, (node) => {
      if (node.url !== undefined) {
        node.url = resolveDocsUrl(locale, trees, version, from, node.url);
      }
    });

/**
 * Gives each image of the trees its intrinsic size, so that it takes its space
 * before it loads. Runs before `remarkDocsUrls` rewrites the URLs.
 */
const remarkDocsImageSizes =
  (trees: DocsTrees, from: string) => () => (root: MarkdownNode) => {
    const definitions = new Map<string | undefined, string | undefined>();
    const images: MarkdownNode[] = [];
    visit(root, (node) => {
      if (node.type === "definition") {
        definitions.set(node.identifier, node.url);
      } else if (node.type === "image" || node.type === "imageReference") {
        images.push(node);
      }
    });

    for (const node of images) {
      const url = node.url ?? definitions.get(node.identifier);

      const size =
        url === undefined ? null : resolveDocsImage(trees, from, url)?.size;

      if (size) {
        node.data = {
          ...node.data,
          hProperties: { ...node.data?.hProperties, ...size },
        };
      }
    }
  };

/** Sugar High reads a fence in a language it lacks as JavaScript. */
const remarkPlaintextFences = () => (root: MarkdownNode) =>
  visit(root, (node) => {
    if (node.type === "code" && !lang(node.lang ?? "")) {
      node.lang = "plaintext";
    }
  });

/** The properties of a Markdown image, which MDX hands over as strings. */
interface MarkdownImageProps {
  readonly alt?: string;
  readonly height?: string;
  readonly src?: string;
  readonly title?: string;
  readonly width?: string;
}

/**
 * An image of the tree at the width the text column (`max-w-3xl`) shows it.
 * Only those get a size from `remarkDocsImageSizes`, and with it a URL that
 * `images.remotePatterns` allows.
 */
const DocsImage = (props: MarkdownImageProps) => {
  const { alt = "", src, title } = props;
  const height = Number(props.height);
  const width = Number(props.width);

  if (!(src && height > 0 && width > 0)) {
    return mdxComponents.img(props);
  }

  // `next/image` serves an SVG as it is only when `src` ends in `.svg`, and
  // `remotePatterns` allows no query.
  const [file] = src.split(/[?#]/u, 1);

  return (
    <Image
      alt={alt}
      // Shows where the image will be until it loads, then lies under it.
      className={`${imageClassName} bg-muted`}
      height={height}
      sizes="(min-width: 48rem) 48rem, 100vw"
      src={src}
      title={title}
      unoptimized={file !== src || file.endsWith(".svg")}
      width={width}
    />
  );
};

interface SectionHeadingProps extends ComponentProps<"h2"> {
  readonly level: "h2" | "h3";
}

/**
 * A heading of an article with the link to itself, which the list of sections
 * leads to as well. A heading `rehype-slug` gave no id is
 * left as it is.
 */
const SectionHeading = async ({
  children,
  id,
  level: Heading,
  ...props
}: SectionHeadingProps) => {
  const t = await getMessages();

  return (
    <Heading className={headingClassNames[Heading]} id={id} {...props}>
      {children}
      {id ? (
        <SectionLink
          copiedNotice={t("docs.sectionLink.copiedNotice")}
          id={id}
          label={t("docs.sectionLink.label", { section: getText(children) })}
        />
      ) : null}
    </Heading>
  );
};

const docsComponents = {
  ...mdxComponents,
  h2: (props: ComponentProps<"h2">) => <SectionHeading level="h2" {...props} />,
  h3: (props: ComponentProps<"h3">) => <SectionHeading level="h3" {...props} />,
  img: DocsImage,
};

interface DocsContentProps {
  readonly slug: readonly string[];
  /** `latest` reads the newest release, whose links then name no version. */
  readonly version: string;
}

/** A page's body, compiled as the site compiles `content/<locale>/*.md`. */
export const DocsContent = async ({
  slug,
  version: linkVersion,
}: DocsContentProps) => {
  const locale = await getRootLocale();

  const version =
    linkVersion === latestVersion ? getCurrentVersion() : linkVersion;

  const served = getDocsVersions().find(({ name }) => name === version);

  // The heading answers a URL without a page with a redirect or a 404.
  if (!served) {
    return null;
  }

  const tree = getDocsTree(version, locale);

  const source =
    locale === docsSourceLocale ? null : getDocsTree(version, docsSourceLocale);

  const translation = tree && findPage(tree, slug);
  const page = translation ?? (source && findPage(source, slug));

  if (!page) {
    return null;
  }

  // An untranslated page's URLs resolve in its own tree, the source locale's.
  const trees = (translation ? [tree, source] : [source]).filter(
    (candidate) => candidate !== null
  );

  const { default: Content } = await evaluate(getDocsMarkdown(page), {
    Fragment,
    jsx,
    jsxs,
    format: "md",
    rehypePlugins: docsRehypePlugins,
    remarkPlugins: [
      ...docsRemarkPlugins,
      remarkDocsImageSizes(trees, page.path),
      remarkDocsUrls(
        locale,
        trees,
        { name: linkVersion, ref: served.ref },
        page.path
      ),
      remarkPlaintextFences,
      remarkSugarHigh,
    ],
  });

  // An untranslated article is read in the source locale.
  return (
    <div lang={translation ? undefined : docsSourceLocale}>
      <Content components={docsComponents} />
    </div>
  );
};
