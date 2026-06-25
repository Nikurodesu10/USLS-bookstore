const { getClient } = require('./_supabase');

exports.handler = async (event) => {
    try {
        const orderId = event.queryStringParameters?.order_id;
        if (!orderId) {
            return { statusCode: 400, body: JSON.stringify({ error: 'order_id is required.' }) };
        }

        const supabase = getClient();

        const { data: order, error: orderErr } = await supabase
            .from('orders')
            .select('*')
            .eq('order_id', orderId)
            .single();
        if (orderErr) throw orderErr;

        const { data: items, error: itemsErr } = await supabase
            .from('order_items')
            .select('*')
            .eq('order_id', orderId);
        if (itemsErr) throw itemsErr;

        return {
            statusCode: 200,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ order, items })
        };
    } catch (err) {
        return {
            statusCode: 404,
            body: JSON.stringify({ error: err.message })
        };
    }
};
