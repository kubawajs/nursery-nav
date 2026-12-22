import { Helmet } from "react-helmet-async";
import { useLocation } from "react-router-dom";

import { SITE_URL } from "../../shared/seo";

interface MetadataProps {
    title: string;
    description?: string;
    image: string;
    /** Keeps pages that do not exist out of search results */
    noIndex?: boolean;
    /** The one address that search results should show for this content */
    canonicalPath?: string;
    /** schema.org objects that describe the page */
    structuredData?: object[];
}

export default function Metadata({ title, description, image, noIndex, canonicalPath, structuredData = [] }: MetadataProps) {
    const { pathname, search } = useLocation();
    const url = SITE_URL + (canonicalPath ?? pathname + search);

    return (
        <Helmet>
            <title>{title}</title>
            {noIndex && <meta name="robots" content="noindex" />}
            {canonicalPath && !noIndex && <link rel="canonical" href={url} />}
            <meta name="description" content={description} />
            <meta property="og:title" content={title} />
            <meta property="og:description" content={description} />
            <meta property="og:image" content={image} />
            <meta property="og:url" content={url} />
            <meta name="twitter:title" content={title} />
            <meta name="twitter:description" content={description} />
            <meta name="twitter:image" content={image} />
            <meta name="twitter:card" content="summary_large_image" />
            {structuredData.map((item, index) => (
                <script key={index} type="application/ld+json">{JSON.stringify(item).replace(/</g, '\\u003c')}</script>
            ))}
        </Helmet>
    )
};
