const { getClient } = require('./_supabase');

exports.handler = async (event) => {
    try {
        const supabase = getClient();
        const categoryId = event.queryStringParameters?.category;

        const { data: categories, error: catErr } = await supabase
            .from('categories')
            .select('*')
            .order('name');
        if (catErr) throw catErr;

        let query = supabase.from('products').select('*').eq('is_active', true).order('name');
        if (categoryId) {
            query = query.eq('category_id', categoryId);
        }
        const { data: products, error: prodErr } = await query;
        if (prodErr) throw prodErr;

        return {
            statusCode: 200,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ categories, products })
        };
    } catch (err) {
        return {
            statusCode: 500,
            body: JSON.stringify({ error: err.message })
        };
    }
};
