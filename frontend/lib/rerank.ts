import 'server-only';
import { fetchWithTimeout } from '@/lib/server-utils';
import { logError } from '@/lib/log';
import { ASSETFEED_API_KEY, JINA_KEY } from '@/lib/env';

const JINA_URL = 'https://api.jina.ai/v1/rerank';
const JINA_MODEL = 'jina-reranker-v2-base-multilingual';
const ASSETFEED_URL = 'https://api.assetfeed.com/api/v1/models/rerank';
const ASSETFEED_MODEL = 'assetfeed/assetfeed-rerank-v1';
const ASSETFEED_MAX_DOCUMENTS = 100;

export async function rerank(query: string, documents: string[]): Promise<any> {
    // Jina stays the default; AssetFeed is used when only ASSETFEED_API_KEY is set.
    const useAssetFeed = !JINA_KEY && !!ASSETFEED_API_KEY;
    const url = useAssetFeed ? ASSETFEED_URL : JINA_URL;
    const model = useAssetFeed ? ASSETFEED_MODEL : JINA_MODEL;
    const key = useAssetFeed ? ASSETFEED_API_KEY : JINA_KEY;
    // AssetFeed accepts at most 100 documents; the rest are dropped from the ranking.
    const docs = useAssetFeed ? documents.slice(0, ASSETFEED_MAX_DOCUMENTS) : documents;

    try {
        const response = await fetchWithTimeout(url, {
            timeout: 2000,
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${key}`,
            },
            body: JSON.stringify({
                model,
                query,
                top_n: 10,
                documents: docs,
            }),
        });

        if (!response.ok) {
            const errorDetails = await response.text();
            throw new Error(`Fetch failed with status code: ${response.status} and Details: ${errorDetails}`);
        }
        const data = await response.json();
        return data.results;
    } catch (error) {
        logError(error, 'rerank');
        return documents.map((_, index) => ({ index }));
    }
}
