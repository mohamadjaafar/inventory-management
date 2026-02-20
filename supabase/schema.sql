-- =============================================
-- StockAI - Inventory Management System Schema
-- =============================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =============================================
-- PROFILES TABLE
-- =============================================
CREATE TABLE IF NOT EXISTS profiles (
  id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  full_name TEXT,
  username TEXT UNIQUE,
  role TEXT NOT NULL DEFAULT 'viewer' CHECK (role IN ('admin', 'manager', 'viewer')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Auto-create profile on user registration
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, full_name, username, role)
  VALUES (
    NEW.id,
    NEW.raw_user_meta_data->>'full_name',
    NEW.raw_user_meta_data->>'username',
    COALESCE(NEW.raw_user_meta_data->>'role', 'viewer')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- =============================================
-- INVENTORY ITEMS TABLE
-- =============================================
CREATE TABLE IF NOT EXISTS inventory_items (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  category TEXT NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 0,
  unit TEXT NOT NULL DEFAULT 'units',
  min_quantity INTEGER NOT NULL DEFAULT 5,
  price DECIMAL(10, 2),
  supplier TEXT,
  sku TEXT UNIQUE,
  status TEXT NOT NULL DEFAULT 'in_stock' CHECK (status IN ('in_stock', 'low_stock', 'ordered', 'discontinued')),
  location TEXT,
  tags TEXT[] DEFAULT '{}',
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index for common queries
CREATE INDEX IF NOT EXISTS idx_inventory_items_status ON inventory_items(status);
CREATE INDEX IF NOT EXISTS idx_inventory_items_category ON inventory_items(category);
CREATE INDEX IF NOT EXISTS idx_inventory_items_name ON inventory_items USING gin(to_tsvector('english', name));

-- =============================================
-- INVENTORY LOGS TABLE
-- =============================================
CREATE TABLE IF NOT EXISTS inventory_logs (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  item_id UUID REFERENCES inventory_items(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  action TEXT NOT NULL CHECK (action IN ('created', 'updated', 'adjusted', 'deleted', 'ordered', 'received')),
  old_quantity INTEGER,
  new_quantity INTEGER,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_inventory_logs_item_id ON inventory_logs(item_id);
CREATE INDEX IF NOT EXISTS idx_inventory_logs_created_at ON inventory_logs(created_at DESC);

-- =============================================
-- UPDATED AT TRIGGER
-- =============================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_inventory_items_updated_at
  BEFORE UPDATE ON inventory_items
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- =============================================
-- ROW LEVEL SECURITY
-- =============================================

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_logs ENABLE ROW LEVEL SECURITY;

-- Helper function to get current user role
CREATE OR REPLACE FUNCTION get_current_user_role()
RETURNS TEXT AS $$
  SELECT role FROM profiles WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- PROFILES POLICIES
CREATE POLICY "Users can view all profiles" ON profiles
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Admins can update any profile" ON profiles
  FOR UPDATE USING (get_current_user_role() = 'admin');

-- INVENTORY ITEMS POLICIES
CREATE POLICY "Authenticated users can view inventory" ON inventory_items
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Admins and managers can insert inventory" ON inventory_items
  FOR INSERT WITH CHECK (get_current_user_role() IN ('admin', 'manager'));

CREATE POLICY "Admins and managers can update inventory" ON inventory_items
  FOR UPDATE USING (get_current_user_role() IN ('admin', 'manager'));

CREATE POLICY "Only admins can delete inventory" ON inventory_items
  FOR DELETE USING (get_current_user_role() = 'admin');

-- INVENTORY LOGS POLICIES
CREATE POLICY "Authenticated users can view logs" ON inventory_logs
  FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Admins and managers can insert logs" ON inventory_logs
  FOR INSERT WITH CHECK (get_current_user_role() IN ('admin', 'manager'));

-- =============================================
-- SEED DATA (Optional - for testing)
-- =============================================

-- Uncomment below to insert sample data after setting up auth:
/*
INSERT INTO inventory_items (name, description, category, quantity, unit, min_quantity, price, supplier, sku, status, location, tags) VALUES
  ('Office Chair', 'Ergonomic mesh chair with lumbar support', 'Furniture', 15, 'units', 5, 299.99, 'OfficePro Ltd', 'CHR-001', 'in_stock', 'Warehouse A', ARRAY['office', 'furniture', 'ergonomic']),
  ('Laptop Dell XPS 15', '15-inch laptop, 16GB RAM, 512GB SSD', 'Electronics', 3, 'units', 5, 1299.99, 'Dell Inc', 'LAP-001', 'low_stock', 'Shelf B2', ARRAY['electronics', 'laptop', 'computing']),
  ('A4 Paper Ream', '80gsm white paper, 500 sheets', 'Office Supplies', 50, 'reams', 20, 8.99, 'Staples Corp', 'PAP-001', 'in_stock', 'Shelf C1', ARRAY['paper', 'office', 'stationery']),
  ('Safety Helmet', 'Hard hat, ANSI Class E rated', 'Safety Equipment', 8, 'units', 10, 45.00, 'SafeGear Inc', 'HLM-001', 'low_stock', 'Safety Cabinet', ARRAY['safety', 'ppe', 'construction']),
  ('Whiteboard Marker Set', 'Pack of 12 assorted colors', 'Office Supplies', 25, 'packs', 10, 12.50, 'Staples Corp', 'MRK-001', 'in_stock', 'Shelf C3', ARRAY['markers', 'office', 'stationery']),
  ('Forklift Battery', '24V industrial forklift battery', 'Automotive', 2, 'units', 3, 850.00, 'PowerCell Ltd', 'BAT-001', 'ordered', 'Warehouse B', ARRAY['battery', 'forklift', 'industrial']),
  ('First Aid Kit', 'Standard 50-person first aid kit', 'Medical Supplies', 5, 'kits', 2, 89.99, 'MedSupply Co', 'FAK-001', 'in_stock', 'Break Room', ARRAY['medical', 'safety', 'first-aid']);
*/
