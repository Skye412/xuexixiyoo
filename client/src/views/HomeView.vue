<script setup>
import { onMounted, ref } from 'vue';

const floatLayer = ref(null);
const fallLayer = ref(null);

const floatItems = ['🌸', '🌷', '🌼', '💮', '🌺', '🌻', '🌹', '🎈', '✨', '⭐', '🎀', '💫', '🌿'];
const fallColors = ['#f48fb1', '#f8bbd0', '#e1bee7', '#ce93d8', '#ffcc80', '#ffab91', '#80deea', '#ffe082'];

onMounted(() => {
  for (let i = 0; i < 30; i++) {
    const el = document.createElement('span');
    el.className = 'float-item';
    el.textContent = floatItems[Math.floor(Math.random() * floatItems.length)];
    el.style.left = Math.random() * 100 + '%';
    el.style.fontSize = (16 + Math.random() * 30) + 'px';
    el.style.animationDuration = (14 + Math.random() * 20) + 's';
    el.style.animationDelay = Math.random() * 18 + 's';
    floatLayer.value.appendChild(el);
  }

  for (let i = 0; i < 22; i++) {
    const el = document.createElement('div');
    el.className = 'fall-item';
    el.style.left = Math.random() * 100 + '%';
    el.style.width = (8 + Math.random() * 14) + 'px';
    el.style.height = (8 + Math.random() * 14) + 'px';
    el.style.background = fallColors[Math.floor(Math.random() * fallColors.length)];
    el.style.borderRadius = Math.random() > 0.5 ? '50% 0 50% 0' : '50%';
    el.style.animationDuration = (7 + Math.random() * 13) + 's';
    el.style.animationDelay = Math.random() * 11 + 's';
    fallLayer.value.appendChild(el);
  }
});
</script>

<template>
  <div class="home-page">
    <div class="float-layer" ref="floatLayer"></div>
    <div class="fall-layer" ref="fallLayer"></div>

    <div class="container">
      <div class="banner">🎪 薛嘻嘻的乐园 🎪</div>
      <div class="corner tl">🎠</div>
      <div class="corner tr">🎡</div>
      <div class="corner bl">🎈</div>
      <div class="corner br">🎪</div>

      <div class="hero-icon">🎠</div>
      <h1>薛嘻嘻的乐园</h1>
      <div class="subtitle">✦ Xuexixi's Playground ✦</div>
      <div class="domain">www.xuexixiyoo.com</div>
      <div class="divider">🌸</div>
      <p>
        🎈 欢迎来到薛嘻嘻的小小乐园 🎈<br>
        这里正在精心布置中，<br>
        好玩的东西马上就来，嘻嘻～
      </p>
      <div class="gates">
        <router-link to="/SearchCinema" class="gate gate-cinema">🎬 影视搜索</router-link>
      </div>
      <div class="status">
        <span class="dot"></span>乐园运转正常
      </div>
      <div class="footer">
        🎠 Powered by Nginx on Alibaba Cloud Linux
      </div>
    </div>
  </div>
</template>

<style scoped>
.home-page {
  min-height: 100vh;
  display: flex;
  justify-content: center;
  align-items: center;
  background: linear-gradient(135deg, #fff0f3 0%, #fff9e6 20%, #f0f4ff 40%, #f3e5f5 65%, #e0f7fa 100%);
  background-size: 400% 400%;
  animation: bgShift 14s ease-in-out infinite;
  overflow: hidden;
}

@keyframes bgShift {
  0%, 100% { background-position: 0% 50%; }
  50% { background-position: 100% 50%; }
}

.float-layer {
  position: fixed;
  top: 0; left: 0;
  width: 100%; height: 100%;
  pointer-events: none;
  z-index: 0;
}

.float-layer :deep(.float-item) {
  position: absolute;
  animation: floatUp linear infinite;
  opacity: 0.7;
}

@keyframes floatUp {
  0% {
    transform: translateY(105vh) rotate(0deg) scale(0.4);
    opacity: 0;
  }
  8% { opacity: 0.75; }
  88% { opacity: 0.55; }
  100% {
    transform: translateY(-8vh) rotate(360deg) scale(1.3);
    opacity: 0;
  }
}

.fall-layer {
  position: fixed;
  top: 0; left: 0;
  width: 100%; height: 100%;
  pointer-events: none;
  z-index: 0;
}

.fall-layer :deep(.fall-item) {
  position: absolute;
  animation: driftDown linear infinite;
  pointer-events: none;
}

@keyframes driftDown {
  0% {
    transform: translateY(-5vh) translateX(0) rotate(0deg);
    opacity: 0;
  }
  4% { opacity: 1; }
  94% { opacity: 0.7; }
  100% {
    transform: translateY(105vh) translateX(60px) rotate(540deg);
    opacity: 0;
  }
}

.container {
  position: relative;
  z-index: 1;
  text-align: center;
  padding: 55px 50px;
  background: rgba(255,255,255,0.82);
  backdrop-filter: blur(24px);
  -webkit-backdrop-filter: blur(24px);
  border-radius: 28px;
  box-shadow:
    0 8px 40px rgba(0,0,0,0.06),
    0 2px 12px rgba(0,0,0,0.03),
    inset 0 0 0 1px rgba(255,255,255,0.5);
  max-width: 600px;
  width: 92%;
  animation: cardIn 0.9s cubic-bezier(0.16, 1, 0.3, 1);
}

@keyframes cardIn {
  0% { opacity: 0; transform: translateY(36px) scale(0.94); }
  100% { opacity: 1; transform: translateY(0) scale(1); }
}

.banner {
  position: absolute;
  top: -14px;
  left: 50%;
  transform: translateX(-50%);
  background: linear-gradient(135deg, #ff6b8a, #ff8e53, #ffb347);
  color: #fff;
  font-size: 0.9em;
  font-weight: 700;
  letter-spacing: 4px;
  padding: 6px 28px;
  border-radius: 20px;
  white-space: nowrap;
  animation: bannerBounce 2.5s ease-in-out infinite;
  box-shadow: 0 4px 16px rgba(255,107,138,0.3);
}

@keyframes bannerBounce {
  0%, 100% { transform: translateX(-50%) translateY(0); }
  50% { transform: translateX(-50%) translateY(-5px); }
}

h1 {
  font-size: 3em;
  margin: 16px 0 8px;
  font-weight: 800;
  letter-spacing: 4px;
  background: linear-gradient(135deg, #ff6b8a 0%, #ff8e53 25%, #f9a825 50%, #7c4dff 75%, #448aff 100%);
  background-size: 300% 300%;
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  animation: titleShine 5s ease-in-out infinite;
}

@keyframes titleShine {
  0%, 100% { background-position: 0% 50%; }
  50% { background-position: 100% 50%; }
}

.subtitle {
  font-size: 1em;
  color: #ff6b8a;
  font-weight: 500;
  letter-spacing: 2px;
  margin-bottom: 6px;
}

.domain {
  font-size: 1.1em;
  color: #ab47bc;
  font-weight: 600;
  margin-bottom: 26px;
  letter-spacing: 1px;
}

.divider {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  margin: 0 auto 26px;
  color: #ccc;
  font-size: 14px;
}

.divider::before,
.divider::after {
  content: '';
  width: 50px;
  height: 3px;
  border-radius: 3px;
  background: linear-gradient(90deg, #ff6b8a, #f9a825, #7c4dff);
}

.divider::after {
  background: linear-gradient(90deg, #7c4dff, #f9a825, #ff6b8a);
}

p {
  color: #555;
  font-size: 1.1em;
  line-height: 2.1;
}

.gates {
  display: flex;
  gap: 14px;
  justify-content: center;
  flex-wrap: wrap;
  margin-top: 26px;
}

.gate {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 10px 22px;
  border-radius: 30px;
  text-decoration: none;
  font-weight: 600;
  font-size: 0.95em;
  transition: all 0.25s;
  letter-spacing: 1px;
}

.gate-cinema {
  background: linear-gradient(135deg, #fff0f3, #fce4ec);
  color: #e91e63;
  box-shadow: 0 2px 12px rgba(233,30,99,0.10);
}

.gate-cinema:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(233,30,99,0.18);
}

.status {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  background: #f3e5f5;
  padding: 9px 22px;
  border-radius: 30px;
  margin-top: 28px;
  color: #7b1fa2;
  font-size: 0.9em;
  font-weight: 500;
}

.status .dot {
  display: inline-block;
  width: 9px; height: 9px;
  background: #4caf50;
  border-radius: 50%;
  animation: pulse 2s infinite;
}

@keyframes pulse {
  0%, 100% { opacity: 1; box-shadow: 0 0 0 0 rgba(76,175,80,0.6); }
  50% { opacity: 0.5; box-shadow: 0 0 0 10px rgba(76,175,80,0); }
}

.footer {
  margin-top: 30px;
  color: #bbb;
  font-size: 0.8em;
  letter-spacing: 0.5px;
}

.corner {
  position: absolute;
  font-size: 26px;
  opacity: 0.35;
  animation: cornerBob 4s ease-in-out infinite;
}

.corner.tl { top: 10px; left: 14px; animation-delay: 0s; }
.corner.tr { top: 10px; right: 14px; animation-delay: -1s; }
.corner.bl { bottom: 10px; left: 14px; animation-delay: -2s; }
.corner.br { bottom: 10px; right: 14px; animation-delay: -3s; }

@keyframes cornerBob {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-4px); }
}

.hero-icon {
  display: inline-block;
  font-size: 62px;
  animation: bounceIn 0.8s cubic-bezier(0.175, 0.885, 0.32, 1.275);
  margin-bottom: 4px;
}

@keyframes bounceIn {
  0% { opacity: 0; transform: scale(0.3); }
  50% { transform: scale(1.1); }
  70% { transform: scale(0.9); }
  100% { opacity: 1; transform: scale(1); }
}
</style>
