import React from 'react';
import Button from './common/Button';
import styles from './ProfileCard.module.scss';
import { 
  FaUniversity, 
  FaInfoCircle, 
  FaMars, 
  FaVenus, 
  FaEdit, 
  FaLock // <-- 1. Import FaLock
} from 'react-icons/fa';

// 2. Add 'onChangePasswordClick' prop
const ProfileCard = ({ userStats = {}, user = {}, onEditClick, onChangePasswordClick }) => { 
  const fullName = (`${userStats?.firstName || ''} ${userStats?.lastName || ''}`).trim() || userStats?.profileName || user?.name || 'User';
  const genderValue = (userStats?.gender || '').toLowerCase();
  const genderIcon = genderValue === 'male'
    ? <FaMars style={{ color: '#3b82f6', marginLeft: 6, verticalAlign: 'middle' }} />
    : genderValue === 'female'
      ? <FaVenus style={{ color: '#ec4899', marginLeft: 6, verticalAlign: 'middle' }} />
      : null;

  return (
    <div className={styles.profileSection}>
      <div className={styles.header}>
        <h2>Your Profile</h2>
      </div>
      <div className={styles.userProfile}> 
        <div className={styles.userAvatar}>
          {userStats?.avatar ? (<img src={userStats.avatar} alt="User avatar" />) : (user?.name?.charAt(0) || 'U')}
        </div>
        <div className={styles.userInfo}>
          <h3 className={styles.userName}>
            {fullName}
            {genderIcon && <span> {genderIcon}</span>}
          </h3>
          <div className={styles.userMeta}>{`@${userStats?.username || ''}`}</div>
          <div className={`${styles.userMeta} ${styles.userMetaSpaced}`}><FaUniversity className={styles.infoIcon} /> {userStats?.university || '-'}</div>
          
          {/* 3. Add the new button inside profileActions */}
          <div className={styles.profileActions}>
            <Button 
              variant="outline" 
              onClick={onEditClick}
              icon={<FaEdit />}
              size="sm"
              style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}
            >
              Edit profile
            </Button>
            
            {/* --- NEW BUTTON ADDED --- */}
            <Button 
              variant="outline" 
              onClick={onChangePasswordClick} // <-- Use new prop
              icon={<FaLock />} // <-- Use new icon
              size="sm"
              style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}
            >
              Change Password
            </Button>
            {/* --- END OF NEW BUTTON --- */}
          </div>
        </div>
      </div>
      {userStats?.bio && (
        <>
          <div className={styles.divider} />
          <div className={styles.infoItemFull}><FaInfoCircle className={styles.infoIcon} /><div><div className={styles.infoLabel}>Bio</div><div className={styles.infoValue}>{userStats.bio}</div></div></div>
        </>
      )}
    </div>
  );
};

export default ProfileCard;