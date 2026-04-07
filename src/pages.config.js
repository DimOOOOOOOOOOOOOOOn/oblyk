import Dashboard from './pages/Dashboard';
import Products from './pages/Products';
import Suppliers from './pages/Suppliers';
import Purchases from './pages/Purchases';
import WarehousePage from './pages/WarehousePage';
import StorePage from './pages/StorePage';
import Transfers from './pages/Transfers';
import Sales from './pages/Sales';
import Reports from './pages/Reports';
import Recipes from './pages/Recipes';
import Production from './pages/Production';
import Layout from './Layout.jsx';

export const PAGES = {
  "Dashboard": Dashboard,
  "Products": Products,
  "Suppliers": Suppliers,
  "Purchases": Purchases,
  "WarehousePage": WarehousePage,
  "StorePage": StorePage,
  "Transfers": Transfers,
  "Sales": Sales,
  "Reports": Reports,
  "Recipes": Recipes,
  "Production": Production,
}

export const pagesConfig = {
  mainPage: "Dashboard",
  Pages: PAGES,
  Layout: Layout,
};