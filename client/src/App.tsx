import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import Dashboard from "./pages/Dashboard";
import Tickets from "./pages/Tickets";
import TicketDetail from "./pages/TicketDetail";
import NewTicket from "./pages/NewTicket";
import Customers from "./pages/Customers";
import Reports from "./pages/Reports";
import AIAssistant from "./pages/AIAssistant";
import Notifications from "./pages/Notifications";
import SLAPage from "./pages/SLA";
import Departments from "./pages/Departments";
import Employees from "./pages/Employees";
import EmployeeNotifications from "./pages/EmployeeNotifications";
import WhatsApp from "./pages/WhatsApp";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/dashboard" component={Dashboard} />
      <Route path="/tickets/new" component={NewTicket} />
      <Route path="/tickets/:id">
        {(params) => <TicketDetail id={params.id} />}
      </Route>
      <Route path="/tickets" component={Tickets} />
      <Route path="/customers" component={Customers} />
      <Route path="/reports" component={Reports} />
      <Route path="/ai-assistant" component={AIAssistant} />
      <Route path="/notifications" component={Notifications} />
      <Route path="/sla" component={SLAPage} />
      <Route path="/departments" component={Departments} />
      <Route path="/employees" component={Employees} />
      <Route path="/employee-notifications" component={EmployeeNotifications} />
      <Route path="/whatsapp" component={WhatsApp} />
      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster richColors position="top-center" />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
