<template>
  <section class="panel profile-editor">
    <div class="panel-heading">
      <div>
        <p class="eyebrow">个人档案</p>
        <h2>{{ profile.nickname }}</h2>
      </div>
      <button class="icon-button danger" type="button" title="重置演示数据" @click="$emit('reset')">↻</button>
    </div>

    <div class="profile-summary">
      <div class="avatar-preview" :class="{ empty: !profile.avatar }">
        <img v-if="profile.avatar" :src="profile.avatar" :alt="profile.nickname" />
        <span v-else>{{ initials }}</span>
      </div>
      <div class="level-block">
        <div class="level-line">
          <strong>Lv.{{ profile.level }}</strong>
          <span>{{ profile.exp }} EXP</span>
        </div>
        <div class="progress-track" aria-label="等级进度">
          <span :style="{ width: `${progress.percent}%` }"></span>
        </div>
        <p>{{ progress.current }} / {{ progress.required }} EXP 到下一级</p>
      </div>
    </div>

    <form class="profile-form" @submit.prevent="saveProfile">
      <label>
        昵称
        <input v-model.trim="form.nickname" maxlength="18" placeholder="输入昵称" />
      </label>
      <label>
        头像（可选）
        <input type="file" accept="image/*" @change="handleAvatarUpload" />
      </label>
      <div class="form-actions">
        <button class="primary-button" type="submit">保存档案</button>
        <button class="ghost-button" type="button" @click="showRegisterModal = true">注册新用户</button>
      </div>
    </form>

    <div class="stats-grid">
      <div>
        <strong>{{ profile.stats.completedTasks }}</strong>
        <span>完成任务</span>
      </div>
      <div>
        <strong>{{ profile.stats.signInStreak }}</strong>
        <span>连续签到</span>
      </div>
      <div>
        <strong>{{ profile.stats.bestSignInStreak }}</strong>
        <span>最佳连续</span>
      </div>
      <div>
        <strong>{{ profile.stats.totalSignIns }}</strong>
        <span>签到总数</span>
      </div>
    </div>

    <button class="sign-button" type="button" :disabled="todaySignedIn" @click="$emit('sign-in')">
      <span>{{ todaySignedIn ? '今日已签到' : '签到领取经验' }}</span>
      <b>+{{ signInReward }} 起</b>
    </button>

    <div class="invite-section">
      <div class="invite-header">
        <p class="eyebrow">我的邀请码</p>
        <h3>邀请好友，双方各得 +{{ inviteExpReward }} EXP</h3>
      </div>

      <div class="invite-code-row">
        <div class="invite-code-box">
          <span class="invite-code">{{ profile.inviteCode }}</span>
        </div>
        <button class="ghost-button copy-button" type="button" @click="copyInviteCode">
          {{ copied ? '已复制' : '复制' }}
        </button>
      </div>

      <div class="invite-progress">
        <div class="invite-progress-header">
          <span>本月邀请进度</span>
          <span :class="{ 'limit-reached': !canInviteThisMonth }">
            {{ monthlyInviteCount }} / {{ inviteMonthlyLimit }} 人
          </span>
        </div>
        <div class="progress-track">
          <span
            :class="{ 'progress-warning': !canInviteThisMonth }"
            :style="{ width: `${(monthlyInviteCount / inviteMonthlyLimit) * 100}%` }"
          ></span>
        </div>
        <p v-if="!canInviteThisMonth" class="limit-warning">
          ⚠ 本月邀请名额已用完，下月将重置
        </p>
      </div>

      <div v-if="profile.invitedBy" class="invited-by">
        <span>由 <b>{{ inviterNickname }}</b> 邀请加入</span>
      </div>

      <div class="invite-list">
        <div class="invite-list-header">
          <p class="eyebrow">邀请记录</p>
          <span>共 {{ profile.invitations?.length || 0 }} 人</span>
        </div>
        <div v-if="!profile.invitations?.length" class="invite-empty">
          <p>还没有邀请好友，复制上方邀请码分享给朋友吧～</p>
        </div>
        <div v-else class="invite-list-content">
          <div v-for="inv in profile.invitations" :key="inv.inviteeId" class="invite-row">
            <div class="invitee-info">
              <span class="invitee-avatar">{{ inv.inviteeNickname.slice(0, 2).toUpperCase() }}</span>
              <div>
                <strong>{{ inv.inviteeNickname }}</strong>
                <small>{{ formatDate(inv.invitedAt) }}</small>
              </div>
            </div>
            <span class="exp-chip" v-if="inv.rewarded">+{{ inviteExpReward }} EXP</span>
          </div>
        </div>
      </div>
    </div>

    <div v-if="showRegisterModal" class="modal-overlay" @click.self="closeRegisterModal">
      <div class="modal-content">
        <div class="modal-header">
          <h3>注册新用户</h3>
          <button class="icon-button" type="button" @click="closeRegisterModal">✕</button>
        </div>
        <form class="register-form" @submit.prevent="submitRegister">
          <label>
            昵称
            <input v-model.trim="registerForm.nickname" maxlength="18" placeholder="输入昵称" />
          </label>
          <label>
            头像（可选）
            <input type="file" accept="image/*" @change="handleRegisterAvatar" />
          </label>
          <label>
            邀请码（可选）
            <input
              v-model.trim="registerForm.inviteCode"
              :class="{ 'input-error': registerError }"
              maxlength="16"
              placeholder="输入邀请码获得奖励"
              @input="onInviteCodeInput"
            />
            <p v-if="registerError" class="error-text">{{ registerError }}</p>
            <p v-else-if="registerInviteValid" class="success-text">
              ✓ 邀请码有效，注册后双方各 +{{ inviteExpReward }} EXP
            </p>
          </label>
          <div class="form-actions">
            <button class="ghost-button" type="button" @click="closeRegisterModal">取消</button>
            <button class="primary-button" type="submit" :disabled="registerSubmitting">
              {{ registerSubmitting ? '注册中...' : '确认注册' }}
            </button>
          </div>
          <p v-if="registerSuccessMsg" class="success-text big">{{ registerSuccessMsg }}</p>
        </form>
      </div>
    </div>
  </section>
</template>

<script setup>
import { computed, reactive, ref, watch } from 'vue';

const props = defineProps({
  profile: { type: Object, required: true },
  progress: { type: Object, required: true },
  todaySignedIn: { type: Boolean, required: true },
  signInReward: { type: Number, required: true },
  monthlyInviteCount: { type: Number, default: 0 },
  canInviteThisMonth: { type: Boolean, default: true },
  inviteExpReward: { type: Number, default: 150 },
  inviteMonthlyLimit: { type: Number, default: 5 },
  validateInviteCode: { type: Function, required: true },
  allProfiles: { type: Array, default: () => [] },
});

const emit = defineEmits(['update', 'register', 'sign-in', 'reset']);

const form = reactive({
  nickname: props.profile.nickname,
  avatar: props.profile.avatar,
});

watch(
  () => props.profile,
  (profile) => {
    form.nickname = profile.nickname;
    form.avatar = profile.avatar;
  },
  { deep: true },
);

const initials = computed(() => props.profile.nickname.slice(0, 2).toUpperCase());

const inviterNickname = computed(() => {
  if (!props.profile.invitedBy) return '';
  const inviter = props.allProfiles.find((p) => p.inviteCode === props.profile.invitedBy);
  return inviter?.nickname || '未知用户';
});

const copied = ref(false);

function copyInviteCode() {
  navigator.clipboard.writeText(props.profile.inviteCode).then(() => {
    copied.value = true;
    setTimeout(() => {
      copied.value = false;
    }, 2000);
  });
}

function formatDate(isoString) {
  const date = new Date(isoString);
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function saveProfile() {
  emit('update', { ...form });
}

const showRegisterModal = ref(false);
const registerForm = reactive({
  nickname: '',
  avatar: '',
  inviteCode: '',
});
const registerError = ref('');
const registerInviteValid = ref(false);
const registerSubmitting = ref(false);
const registerSuccessMsg = ref('');

function closeRegisterModal() {
  showRegisterModal.value = false;
  registerForm.nickname = '';
  registerForm.avatar = '';
  registerForm.inviteCode = '';
  registerError.value = '';
  registerInviteValid.value = false;
  registerSuccessMsg.value = '';
  registerSubmitting.value = false;
}

function onInviteCodeInput() {
  registerError.value = '';
  registerInviteValid.value = false;
  if (!registerForm.inviteCode) return;
  const result = props.validateInviteCode(registerForm.inviteCode);
  if (result.valid) {
    registerInviteValid.value = true;
  } else if (registerForm.inviteCode.length >= 6) {
    registerError.value = result.error;
  }
}

function handleRegisterAvatar(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    registerForm.avatar = String(reader.result || '');
  };
  reader.readAsDataURL(file);
}

function handleAvatarUpload(event) {
  const file = event.target.files?.[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    form.avatar = String(reader.result || '');
  };
  reader.readAsDataURL(file);
}

function submitRegister() {
  if (registerSubmitting.value) return;
  registerError.value = '';

  if (registerForm.inviteCode) {
    const result = props.validateInviteCode(registerForm.inviteCode);
    if (!result.valid) {
      registerError.value = result.error;
      return;
    }
  }

  registerSubmitting.value = true;
  const result = emit('register', {
    nickname: registerForm.nickname || '新成员',
    avatar: registerForm.avatar,
    inviteCode: registerForm.inviteCode,
  });

  setTimeout(() => {
    registerSubmitting.value = false;
    if (result?.inviteRewardGiven) {
      registerSuccessMsg.value = `🎉 注册成功！获得 +${props.inviteExpReward} EXP 邀请奖励`;
    } else {
      registerSuccessMsg.value = '🎉 注册成功！';
    }
    setTimeout(() => {
      closeRegisterModal();
    }, 1500);
  }, 300);
}
</script>
