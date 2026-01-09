import React, { useEffect, useMemo } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import styles from './Dashboard.module.scss';
import Button from '../../components/common/Button';
import ModuleLoader from '../../components/common/ModuleLoader';
import { useProfessorDashboardStore } from '../../stores/professor/useProfessorDashboardStore';
import { 
  FaUsers, 
  FaCode, 
  FaUserPlus, 
  FaPlus, 
  FaChartLine, 
  FaCodeBranch,
  FaArrowUp,
  FaArrowDown,
  FaInfoCircle,
  FaChartBar,
  FaChartPie,
  FaTrophy
} from 'react-icons/fa';
import { Link } from 'react-router-dom';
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
import { Line, Bar, Doughnut } from 'react-chartjs-2';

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
  const { username, token } = useAuth();
  const {
    loading,
    error,
    stats,
    growth,
    activeChart,
    chartData,
    problemDistribution,
    submissionsByType,
    setActiveChart,
    fetchDashboardData,
  } = useProfessorDashboardStore();
  
  useEffect(() => {
    if (token) {
      const { cachedData, lastFetch } = useProfessorDashboardStore.getState();
      const CACHE_EXPIRATION = 5 * 60 * 1000; 
      
      if (cachedData && lastFetch) {
        const isCacheExpired = Date.now() - lastFetch > CACHE_EXPIRATION;
        if (!isCacheExpired) {
          return; 
        }
      }
      
      fetchDashboardData();
    }
  }, [token, fetchDashboardData]);
  
  const lineChartOptions = useMemo(() => ({
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    hover: { animationDuration: 0 },
    responsiveAnimationDuration: 0,
    plugins: {
      legend: { position: 'top', labels: { usePointStyle: true, boxWidth: 6, color: '#ffffff'} }
    },
    scales: {
      y: { beginAtZero: true, grid: { color: 'rgba(0, 0, 0, 1)' } },
      x: { grid: { display: false } }
    },
    elements: { point: { radius: 3, hoverRadius: 6 } }
  }), []);

  const lineChartData = useMemo(() => {
    const empty = { labels: [], datasets: [] };
    if (!chartData) return empty;
    const raw = chartData[activeChart];
    if (!raw) return empty;
    const cloned = JSON.parse(JSON.stringify(raw));
    if (cloned.datasets && cloned.datasets.length > 0) {
      if (cloned.datasets[0]) {
        cloned.datasets[0].borderColor = 'rgb(245, 101, 101)';
        cloned.datasets[0].backgroundColor = 'rgba(245, 101, 101, 0.1)';
        cloned.datasets[0].tension = 0.4;
        cloned.datasets[0].fill = true;
      }
      if (cloned.datasets[1]) {
        cloned.datasets[1].borderColor = 'rgb(213, 63, 140)';
        cloned.datasets[1].backgroundColor = 'rgba(213, 63, 140, 0.1)';
        cloned.datasets[1].tension = 0.4;
        cloned.datasets[1].fill = true;
      }
    }
    return cloned;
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
    if (!problemDistribution) {
      return {
        labels: [],
        datasets: []
      };
    }
    
    const data = JSON.parse(JSON.stringify(problemDistribution));
    
    if (data.datasets && data.datasets.length > 0) {
      data.datasets[0].backgroundColor = [
        'rgba(72, 187, 120, 0.8)', 
        'rgba(237, 137, 54, 0.8)', 
        'rgba(245, 101, 101, 0.8)', 
      ];
      data.datasets[0].borderColor = [
        'rgba(72, 187, 120, 1)',
        'rgba(237, 137, 54, 1)',
        'rgba(245, 101, 101, 1)',
      ];
      data.datasets[0].borderWidth = 1;
    }
    
    return data;
  };

  const getSubmissionsByTypeData = () => {
    if (!submissionsByType) {
      return {
        labels: [],
        datasets: []
      };
    }
    
    const data = JSON.parse(JSON.stringify(submissionsByType));
    
    if (data.datasets && data.datasets.length > 0) {
      data.datasets[0].backgroundColor = [
        'rgba(72, 187, 120, 0.7)', 
        'rgba(245, 101, 101, 0.7)', 
        'rgba(237, 137, 54, 0.7)', 
        'rgba(159, 122, 234, 0.7)', 
        'rgba(160, 174, 192, 0.7)', 
      ];
      data.datasets[0].borderWidth = 0;
      data.datasets[0].borderRadius = 4;
    }
    
    return data;
  };
  
  if (loading) {
    return <ModuleLoader title="Loading Dashboard" message="Please wait while we load the dashboard data..." />;
  }

  if (error) {
    return (
      <div className={styles.errorContainer}>
        <h2>Error Loading Dashboard</h2>
        <p>{error}</p>
        <Button onClick={() => window.location.reload()}>
          Retry
        </Button>
      </div>
    );
  }
  
  return (
    <div className={styles.dashboardContainer}>
      <div className={styles.headerContainer}>
        <h1>Professor Dashboard</h1>
      </div>
      
      <div className={styles.welcomeSection}>
        <div className={styles.welcomeContent}>
          <h3>Welcome back, {username || 'Professor'}!</h3>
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
              <div className={styles.cardTitle}>TOTAL SUBMISSIONS</div>
              <div className={styles.cardValue}>{stats.submissions}</div>
            </div>
            <div className={styles.cardIcon}>
              <FaCodeBranch />
            </div>
          </div>
          <div className={`${styles.cardTrend} ${growth.submissions >= 0 ? styles.positive : styles.negative}`}>
            {growth.submissions >= 0 ? <FaArrowUp /> : <FaArrowDown />} {Math.abs(growth.submissions)}% {growth.submissions >= 0 ? 'increase' : 'decrease'} from last month
          </div>
        </div>
        
        <div className={styles.statCard}>
          <div className={styles.cardTop}>
            <div>
              <div className={styles.cardTitle}>TOTAL COMPETITIONS</div>
              <div className={styles.cardValue}>{stats.competitions}</div>
            </div>
            <div className={styles.cardIcon}>
              <FaTrophy />
            </div>
          </div>
          <div className={`${styles.cardTrend} ${growth.competitions >= 0 ? styles.positive : styles.negative}`}>
            {growth.competitions >= 0 ? <FaArrowUp /> : <FaArrowDown />} {Math.abs(growth.competitions)}% {growth.competitions >= 0 ? 'increase' : 'decrease'} from last month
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
              <FaUserPlus />
            </div>
            <div className={styles.quickStatContent}>
              <div className={styles.quickStatTitle}>USERS MANAGEMENT</div>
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
              <FaPlus />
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
              <div className={styles.quickStatTitle}>COMPETITIONS</div>
              <div className={styles.quickStatValue}>Manage Competitions</div>
            </div>
            <div className={styles.quickStatAction}>
              <Link to="/competitions">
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
      
    </div>
  );
};

export default Dashboard;