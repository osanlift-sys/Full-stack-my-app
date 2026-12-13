import {
  ArrowUpRight,
  Boxes,
  BriefcaseBusiness,
  Building2,
  CircleHelp,
  ClipboardList,
  Package,
  ShieldCheck,
  Users,
  WalletCards,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { apiClient, getApiErrorMessage } from "../api/apiClient";
import styles from "./OverallDashboard.module.css";

const initialDashboard = {
  usersByRole: {},
  bills: {},
  ordersByStatus: {},
};

const quickLinks = [
  {
    title: "Projects & service",
    description: "Review project schedules, service records, and work in progress.",
    to: "/Projects",
    icon: BriefcaseBusiness,
    tone: "blue",
  },
  {
    title: "Clients & offers",
    description: "Open client records, proposals, invoices, and challans.",
    to: "/Clints/ClintList",
    icon: Building2,
    tone: "purple",
  },
  {
    title: "Inventory & billing",
    description: "Manage stock, purchases, and sales in one place.",
    to: "/InventoryBilling",
    icon: Boxes,
    tone: "green",
  },
  {
    title: "Team & attendance",
    description: "View employee profiles, attendance, and payroll.",
    to: "/EmployeeData/EmployeeList",
    icon: Users,
    tone: "orange",
  },
  {
    title: "AI Bay",
    description: "Review income summaries and operational expenses.",
    to: "/ai-bay",
    icon: ClipboardList,
    tone: "cyan",
  },
  {
    title: "Admin & permissions",
    description: "Manage user access, roles, and system permissions.",
    to: "/AdminPanel",
    icon: ShieldCheck,
    tone: "rose",
  },
];

const formatCount = (value) => new Intl.NumberFormat("en-BD").format(Number(value) || 0);

const formatMoney = (value) => {
  const amount = Number(value);
  return new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 0,
  }).format(Number.isFinite(amount) ? amount : 0);
};

function OverallDashboard() {
  const user = useSelector((state) => state.auth?.user);
  const [dashboard, setDashboard] = useState(initialDashboard);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;

    const loadDashboard = async () => {
      setLoading(true);
      setError("");
      try {
        const { data } = await apiClient.get("/reports/dashboard");
        if (active) setDashboard(data.dashboard);
      } catch (requestError) {
        if (active) setError(getApiErrorMessage(requestError));
      } finally {
        if (active) setLoading(false);
      }
    };

    loadDashboard();
    return () => {
      active = false;
    };
  }, [refreshKey]);

  const orderCount = Object.values(dashboard.ordersByStatus || {}).reduce(
    (total, count) => total + Number(count || 0),
    0
  );
  const metrics = [
    {
      label: "Employees",
      value: formatCount(dashboard.usersByRole?.EMPLOYEE),
      icon: Users,
      tone: "blue",
    },
    {
      label: "Clients",
      value: formatCount(dashboard.usersByRole?.CLIENT),
      icon: Building2,
      tone: "purple",
    },
    {
      label: "Active products",
      value: formatCount(dashboard.activeProductCount),
      icon: Package,
      tone: "green",
    },
    {
      label: "Orders",
      value: formatCount(orderCount),
      icon: Boxes,
      tone: "orange",
    },
    {
      label: "Invoices",
      value: formatCount(dashboard.bills?.count),
      icon: WalletCards,
      tone: "cyan",
    },
    {
      label: "Total billed",
      value: formatMoney(dashboard.bills?.total),
      icon: WalletCards,
      tone: "blue",
    },
    {
      label: "Outstanding",
      value: formatMoney(dashboard.bills?.outstanding),
      icon: WalletCards,
      tone: "rose",
    },
    {
      label: "Collected this month",
      value: formatMoney(dashboard.collectionsThisMonth),
      icon: WalletCards,
      tone: "green",
    },
  ];

  return (
    <main className={styles.dashboard}>
      <section className={styles.welcomePanel}>
        <div className={styles.welcomeContent}>
          <p className={styles.eyebrow}>OSAN LIFT · OVERVIEW</p>
          <h1>Welcome back, {user?.name || "Admin"}</h1>
          <p className={styles.welcomeText}>
            Here’s your business at a glance. Use the shortcuts below to manage
            day-to-day operations.
          </p>
        </div>
        <div className={styles.welcomeAside}>
          <span className={styles.todayLabel}>TODAY</span>
          <strong>
            {new Intl.DateTimeFormat("en-BD", {
              dateStyle: "long",
            }).format(new Date())}
          </strong>
          <button
            type="button"
            className={styles.refreshButton}
            onClick={() => setRefreshKey((key) => key + 1)}
            disabled={loading}
          >
            {loading ? "Refreshing…" : "Refresh overview"}
          </button>
        </div>
      </section>

      <section className={styles.metricsSection} aria-labelledby="metrics-heading">
        <div className={styles.sectionHeading}>
          <div>
            <p className={styles.eyebrow}>BUSINESS SNAPSHOT</p>
            <h2 id="metrics-heading">Key numbers</h2>
          </div>
          <span className={styles.liveLabel}>
            <span className={styles.liveDot} />
            Live data
          </span>
        </div>

        {error ? (
          <div className={styles.stateMessage} role="alert">
            <CircleHelp size={20} />
            <span>{error}</span>
            <button type="button" onClick={() => setRefreshKey((key) => key + 1)}>
              Try again
            </button>
          </div>
        ) : (
          <div className={styles.metricsGrid} aria-busy={loading}>
            {metrics.map(({ label, value, icon: Icon, tone }) => (
              <article className={styles.metricCard} key={label}>
                <span className={`${styles.metricIcon} ${styles[tone]}`}>
                  <Icon size={20} aria-hidden="true" />
                </span>
                <span className={styles.metricLabel}>{label}</span>
                <strong className={loading ? styles.loadingValue : ""}>
                  {loading ? "—" : value}
                </strong>
              </article>
            ))}
          </div>
        )}
      </section>

      <section className={styles.quickLinksSection} aria-labelledby="quick-links-heading">
        <div className={styles.sectionHeading}>
          <div>
            <p className={styles.eyebrow}>GO TO WORK</p>
            <h2 id="quick-links-heading">Manage your business</h2>
          </div>
        </div>
        <div className={styles.quickLinksGrid}>
          {quickLinks.map(({ title, description, to, icon: Icon, tone }) => (
            <Link to={to} className={styles.quickLinkCard} key={title}>
              <span className={`${styles.quickLinkIcon} ${styles[tone]}`}>
                <Icon size={22} aria-hidden="true" />
              </span>
              <span className={styles.quickLinkText}>
                <strong>{title}</strong>
                <span>{description}</span>
              </span>
              <ArrowUpRight className={styles.linkArrow} size={19} aria-hidden="true" />
            </Link>
          ))}
        </div>
      </section>

      <footer className={styles.dashboardFooter}>
        <ShieldCheck size={17} aria-hidden="true" />
        <span>Admin overview · Your role has access to all business areas</span>
      </footer>
    </main>
  );
}

export default OverallDashboard;
