import React, { useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Line, Bar, Doughnut } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';
import { 
  FaUsers, 
  FaCode, 
  FaGraduationCap, 
  FaChartLine, 
  FaExclamationTriangle,
  FaUserEdit,
  FaRegClock,
  FaArrowUp,
  FaArrowDown,
  FaInfoCircle,
  FaChartBar,
  FaChartPie,
  FaTrophy
} from 'react-icons/fa';
import Button from '../../components/common/Button';
import ModuleLoader from '../../components/common/ModuleLoader';
import { useDashboardStore } from '../../stores/admin/useDashboardStore';
import styles from './Dashboard.module.scss';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

ChartJS.defaults.responsive = true;
ChartJS.defaults.maintainAspectRatio = false;

const Dashboard = () => {
  const {
    loading,
    error,
    stats,
    growth,
    activeChart,
    chartData,
    problemDistribution,
    submissionsByType,
    recentActivities,
    setActiveChart,
    fetchDashboardData,
  } = useDashboardStore();
  
  useEffect(() => {
    const { cachedData, lastFetch } = useDashboardStore.getState();
    const CACHE_EXPIRATION = 5 * 60 * 1000;
    
    if (cachedData && lastFetch) {
      const isCacheExpired = Date.now() - lastFetch > CACHE_EXPIRATION;
      if (!isCacheExpired) return;
    }
    
    fetchDashboardData();
  }, [fetchDashboardData]);
  
  const lineChartOptions = useMemo(() => ({
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    hover: { animationDuration: 0 },
    responsiveAnimationDuration: 0,
    plugins: {
      legend: { position: 'top', labels: { usePointStyle: true, boxWidth: 6 } }
    },
    scales: {
      y: { beginAtZero: true, grid: { color: 'rgba(0, 0, 0, 0.05)' } },
      x: { grid: { display: false } }
    },
    elements: { point: { radius: 3, hoverRadius: 6 } }
  }), []);

  const lineChartData = useMemo(() => {
    if (!chartData?.[activeChart]) return { labels: [], datasets: [] };
    
    const raw = chartData[activeChart];
    return {
      ...raw,
      datasets: raw.datasets.map((ds, index) => ({
        ...ds,
        tension: 0.4,
        fill: true,
        borderColor: index === 0 ? 'rgb(245, 101, 101)' : 'rgb(213, 63, 140)',
        backgroundColor: index === 0 ? 'rgba(245, 101, 101, 0.1)' : 'rgba(213, 63, 140, 0.1)'
      }))
    };
  }, [chartData, activeChart]);

  const doughnutOptions = useMemo(() => ({
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    hover: { animationDuration: 0 },
    responsiveAnimationDuration: 0,
    plugins: { legend: { position: 'right', labels: { usePointStyle: true, boxWidth: 6 } } },
    cutout: '70%'
  }), []);

  const barOptions = useMemo(() => ({
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    hover: { animationDuration: 0 },
    responsiveAnimationDuration: 0,
    plugins: { legend: { display: false } },
    scales: {
      y: { beginAtZero: true, grid: { color: 'rgba(0, 0, 0, 0.05)' } },
      x: { grid: { display: false } }
    }
  }), []);

  const getProblemDistributionData = () => {
    if (!problemDistribution) return { labels: [], datasets: [] };
    
    return {
      ...problemDistribution,
      datasets: problemDistribution.datasets.map(ds => ({
        ...ds,
        backgroundColor: [
          'rgba(72, 187, 120, 0.8)',
          'rgba(237, 137, 54, 0.8)',
          'rgba(245, 101, 101, 0.8)',
        ],
        borderColor: [
          'rgba(72, 187, 120, 1)',
          'rgba(237, 137, 54, 1)',
          'rgba(245, 101, 101, 1)',
        ],
        borderWidth: 1
      }))
    };
  };

  const getSubmissionsByTypeData = () => {
    if (!submissionsByType) return { labels: [], datasets: [] };
    
    return {
      ...submissionsByType,
      datasets: submissionsByType.datasets.map(ds => ({
        ...ds,
        backgroundColor: [
          'rgba(72, 187, 120, 0.7)',
          'rgba(245, 101, 101, 0.7)',
          'rgba(237, 137, 54, 0.7)',
          'rgba(159, 122, 234, 0.7)',
          'rgba(160, 174, 192, 0.7)',
        ],
        borderWidth: 0,
        borderRadius: 4
      }))
    };
  };

  if (loading) {
    return <ModuleLoader title="Loading Dashboard" message="Please wait while we load the dashboard data..." />;
  }

  if (error) {
    return (
      <div className={styles.errorContainer}>
        <h2>Error Loading Dashboard</h2>
        <p>{error}</p>
        <Button onClick={() => window.location.reload()}>Retry</Button>
      </div>
    );
  }
  
  return (
    <div className={styles.dashboardContainer}>
      <div className={styles.headerContainer}>
        <h1>Admin Dashboard</h1>
      </div>
      
      <div className={styles.welcomeSection}>
        <div className={styles.welcomeContent}>
          <h3>Welcome back, Admin!</h3>
          <p>
            From this dashboard you can manage users, problems, and monitor platform activity.
            Here's an overview of the current system status and recent activities.
          </p>
        </div>
        <div className={styles.welcomeActions}>
          <Button variant="secondary" hoverEffect="shine">
            <FaInfoCircle /> Platform Status
          </Button>
        </div>
      </div>
      
      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <div className={styles.cardTop}>
            <div>
              <div className={styles.cardTitle}>TOTAL STUDENTS</div>
              <div className={styles.cardValue}>{stats.users}</div>
            </div>
            <div className={styles.cardIcon}>
              <FaUsers />
            </div>
          </div>
          <div className={`${styles.cardTrend} ${growth.users >= 0 ? styles.positive : styles.negative}`}>
            {growth.users >= 0 ? <FaArrowUp /> : <FaArrowDown />} {Math.abs(growth.users)}% {growth.users >= 0 ? 'increase' : 'decrease'} from last month
          </div>
        </div>
        
        <div className={styles.statCard}>
          <div className={styles.cardTop}>
            <div>
              <div className={styles.cardTitle}>TOTAL STAFF</div>
              <div className={styles.cardValue}>{stats.staff}</div>
            </div>
            <div className={styles.cardIcon}>
              <FaGraduationCap />
            </div>
          </div>
          <div className={`${styles.cardTrend} ${growth.staff >= 0 ? styles.positive : styles.negative}`}>
            {growth.staff >= 0 ? <FaArrowUp /> : <FaArrowDown />} {Math.abs(growth.staff)}% {growth.staff >= 0 ? 'increase' : 'decrease'} from last month
          </div>
        </div>
        
        <div className={styles.statCard}>
          <div className={styles.cardTop}>
            <div>
              <div className={styles.cardTitle}>TOTAL PROBLEMS</div>
              <div className={styles.cardValue}>{stats.problems}</div>
            </div>
            <div className={styles.cardIcon}>
              <FaCode />
            </div>
          </div>
          <div className={`${styles.cardTrend} ${growth.problems >= 0 ? styles.positive : styles.negative}`}>
            {growth.problems >= 0 ? <FaArrowUp /> : <FaArrowDown />} {Math.abs(growth.problems)}% {growth.problems >= 0 ? 'increase' : 'decrease'} from last month
          </div>
        </div>
        
        <div className={styles.statCard}>
          <div className={styles.cardTop}>
            <div>
              <div className={styles.cardTitle}>TOTAL RANKS</div>
              <div className={styles.cardValue}>{stats.ranks}</div>
            </div>
            <div className={styles.cardIcon}>
              <FaTrophy />
            </div>
          </div>
          <div className={`${styles.cardTrend} ${growth.ranks >= 0 ? styles.positive : styles.negative}`}>
            {growth.ranks >= 0 ? <FaArrowUp /> : <FaArrowDown />} {Math.abs(growth.ranks)}% {growth.ranks >= 0 ? 'increase' : 'decrease'} from last month
          </div>
        </div>
      </div>
      
      <div className={styles.twoColumnGrid}>
        <div className={styles.chartSection}>
          <div className={styles.chartHeader}>
            <h3><FaChartLine /> User Activity Overview</h3>
            <div className={styles.chartFilters}>
              <div className={styles.filterButtonGroup}>
                <Button
                  className={`${styles.filterButton} ${activeChart === 'weekly' ? styles.filterButtonActive : ''}`}
                  variant="outline"
                  onClick={() => setActiveChart('weekly')}
                >
                  Weekly
                </Button>
                <Button
                  className={`${styles.filterButton} ${activeChart === 'monthly' ? styles.filterButtonActive : ''}`}
                  variant="outline"
                  onClick={() => setActiveChart('monthly')}
                >
                  Monthly
                </Button>
                <Button
                  className={`${styles.filterButton} ${activeChart === 'yearly' ? styles.filterButtonActive : ''}`}
                  variant="outline"
                  onClick={() => setActiveChart('yearly')}
                >
                  Yearly
                </Button>
              </div>
            </div>
          </div>
          
          <div className={styles.chartWrapper}>
            <div className={styles.chartContainer}>
              <Line data={lineChartData} options={lineChartOptions} />
            </div>
          </div>
        </div>
        
        <div className={styles.quickStatsSection}>
          <h3 className={styles.sectionTitle}><FaChartPie /> Problem Distribution</h3>
          <div className={styles.chartWrapper}>
            <div className={styles.chartContainer}>
              <Doughnut data={getProblemDistributionData()} options={doughnutOptions} />
            </div>
          </div>
        </div>
      </div>
      
      <div className={styles.chartSection}>
        <h3 className={styles.sectionTitle}><FaChartLine /> Quick Actions</h3>
        <div className={styles.quickActionsGrid}>
          <div className={styles.quickStatItem}>
            <div className={`${styles.quickStatIcon} ${styles.usersIcon}`}>
              <FaUsers />
            </div>
            <div className={styles.quickStatContent}>
              <div className={styles.quickStatTitle}>STAFF MANAGEMENT</div>
              <div className={styles.quickStatValue}>Manage Staff</div>
            </div>
            <div className={styles.quickStatAction}>
              <Link to="/staff">
                <Button variant="primary" hoverEffect="shine">View All</Button>
              </Link>
            </div>
          </div>

          <div className={styles.quickStatItem}>
            <div className={`${styles.quickStatIcon} ${styles.usersIcon}`}>
              <FaUsers />
            </div>
            <div className={styles.quickStatContent}>
              <div className={styles.quickStatTitle}>USER MANAGEMENT</div>
              <div className={styles.quickStatValue}>Manage Users</div>
            </div>
            <div className={styles.quickStatAction}>
              <Link to="/users">
                <Button variant="primary" hoverEffect="shine">View All</Button>
              </Link>
            </div>
          </div>
          
          <div className={styles.quickStatItem}>
            <div className={`${styles.quickStatIcon} ${styles.problemsIcon}`}>
              <FaCode />
            </div>
            <div className={styles.quickStatContent}>
              <div className={styles.quickStatTitle}>PROBLEM BANK</div>
              <div className={styles.quickStatValue}>Manage Problems</div>
            </div>
            <div className={styles.quickStatAction}>
              <Link to="/problems">
                <Button variant="primary" hoverEffect="shine">View All</Button>
              </Link>
            </div>
          </div>

          <div className={styles.quickStatItem}>
            <div className={`${styles.quickStatIcon} ${styles.ranksIcon}`}>
              <FaTrophy />
            </div>
            <div className={styles.quickStatContent}>
              <div className={styles.quickStatTitle}>RANK MANAGEMENT</div>
              <div className={styles.quickStatValue}>Manage Ranks</div>
            </div>
            <div className={styles.quickStatAction}>
              <Link to="/ranks">
                <Button variant="primary" hoverEffect="shine">View All</Button>
              </Link>
            </div>
          </div>
        </div>
      </div>
      
      <div className={styles.chartSection}>
        <h3 className={styles.sectionTitle}><FaChartBar /> Submissions by Type</h3>
        <div className={styles.chartWrapper}>
          <div className={styles.chartContainer}>
            <Bar data={getSubmissionsByTypeData()} options={barOptions} />
          </div>
        </div>
      </div>
      
      <div className={styles.chartSection}>
        <h3 className={styles.sectionTitle}><FaRegClock /> Recent Activity</h3>
        {recentActivities.length > 0 ? (
          <div className={styles.recentActivitiesList}>
            {recentActivities.map(activity => (
              <div className={styles.activityItem} key={activity.id}>
                <div className={`${styles.activityIcon} ${styles[activity.type]}`}>
                  {activity.type === 'users' && <FaUserEdit />}
                  {activity.type === 'problems' && <FaCode />}
                  {activity.type === 'primary' && <FaExclamationTriangle />}
                </div>
                <div className={styles.activityContent}>
                  <div className={styles.activityTitle}>{activity.title}</div>
                  <div className={styles.activityMeta}>
                    <span>{activity.description}</span>
                    <span className={styles.activityTime}>{activity.time}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className={styles.constructionMessage}>
            <FaExclamationTriangle className={styles.constructionIcon} />
            <p>No recent audit activity yet.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Dashboard;