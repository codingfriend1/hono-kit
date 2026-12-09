/**
 * HTML for the API reference (Scalar), loading each OpenAPI document as a source.
 *
 * @param {{ title: string, url: string }[]} sources
 */
export declare const docsPage: (sources: {
    title: string;
    url: string;
}[]) => string;
