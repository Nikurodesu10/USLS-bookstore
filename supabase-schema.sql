-- =========================================================
-- USLS Bookstore — Supabase (Postgres) Schema
-- Run this in the Supabase SQL Editor (Project > SQL Editor > New query)
-- =========================================================

create table if not exists categories (
    category_id serial primary key,
    name text not null
);

create table if not exists products (
    product_id serial primary key,
    category_id int references categories(category_id) on delete set null,
    name text not null,
    description text,
    price numeric(10,2) not null default 0,
    stock_quantity int not null default 0,
    image_path text,
    is_active boolean not null default true,
    created_at timestamptz default now()
);

create table if not exists orders (
    order_id serial primary key,
    student_name text not null,
    student_number text not null,
    student_email text not null,
    course_year text,
    fulfillment text not null default 'pickup' check (fulfillment in ('pickup','delivery')),
    delivery_address text,
    total_amount numeric(10,2) not null default 0,
    status text not null default 'pending' check (status in ('pending','processing','ready','completed','cancelled')),
    created_at timestamptz default now()
);

create table if not exists order_items (
    order_item_id serial primary key,
    order_id int not null references orders(order_id) on delete cascade,
    product_id int not null references products(product_id),
    product_name text not null,
    unit_price numeric(10,2) not null,
    quantity int not null,
    subtotal numeric(10,2) not null
);

-- Sample categories
insert into categories (name) values
('Textbooks'), ('School Supplies'), ('Uniforms'), ('Merchandise');

-- Sample products
insert into products (category_id, name, description, price, stock_quantity, image_path) values
(1, 'Programming Logic and Design', 'BSIT 1st year reference book', 450.00, 25, null),
(1, 'Data Structures and Algorithms', 'BSIT 2nd year reference book', 520.00, 18, null),
(2, 'USLS Logbook', 'Official university logbook', 85.00, 100, null),
(2, 'Blue Books (Pack of 5)', 'Exam answer booklets', 60.00, 200, null),
(3, 'PE Uniform Set', 'Standard PE uniform, unisex', 650.00, 40, null),
(4, 'USLS Lasallian Hoodie', 'Official merchandise hoodie', 750.00, 30, null);

-- =========================================================
-- Row Level Security
-- The Netlify Functions use the SERVICE ROLE key (bypasses RLS),
-- so the frontend never talks to Supabase directly with a public key.
-- We still enable RLS and leave no public policies, so the anon key
-- (if ever exposed) cannot read/write anything.
-- =========================================================
alter table categories enable row level security;
alter table products enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;

-- =========================================================
-- Atomic checkout function
-- Takes the cart as JSON, re-validates stock/price server-side,
-- creates the order + items, and deducts stock — all in one
-- transaction so two students can't oversell the same item.
--
-- cart_items example: [{"product_id": 1, "quantity": 2}, ...]
-- =========================================================
create or replace function place_order(
    p_student_name text,
    p_student_number text,
    p_student_email text,
    p_course_year text,
    p_fulfillment text,
    p_delivery_address text,
    p_cart_items jsonb
) returns int
language plpgsql
as $$
declare
    v_order_id int;
    v_total numeric(10,2) := 0;
    v_item jsonb;
    v_product products%rowtype;
    v_subtotal numeric(10,2);
begin
    -- Lock and validate every product first
    for v_item in select * from jsonb_array_elements(p_cart_items)
    loop
        select * into v_product from products
            where product_id = (v_item->>'product_id')::int
            for update;

        if v_product is null or not v_product.is_active then
            raise exception 'Product % is no longer available', v_item->>'product_id';
        end if;

        if v_product.stock_quantity < (v_item->>'quantity')::int then
            raise exception 'Not enough stock for %', v_product.name;
        end if;

        v_total := v_total + (v_product.price * (v_item->>'quantity')::int);
    end loop;

    insert into orders (student_name, student_number, student_email, course_year, fulfillment, delivery_address, total_amount, status)
    values (p_student_name, p_student_number, p_student_email, p_course_year, p_fulfillment, p_delivery_address, v_total, 'pending')
    returning order_id into v_order_id;

    for v_item in select * from jsonb_array_elements(p_cart_items)
    loop
        select * into v_product from products where product_id = (v_item->>'product_id')::int;
        v_subtotal := v_product.price * (v_item->>'quantity')::int;

        insert into order_items (order_id, product_id, product_name, unit_price, quantity, subtotal)
        values (v_order_id, v_product.product_id, v_product.name, v_product.price, (v_item->>'quantity')::int, v_subtotal);

        update products set stock_quantity = stock_quantity - (v_item->>'quantity')::int
            where product_id = v_product.product_id;
    end loop;

    return v_order_id;
end;
$$;
