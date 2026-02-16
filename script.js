// 状态常量定义
const STATE_INIT = 'INIT';                   // 初始状态
const STATE_INPUT_1 = 'INPUT_1';             // 输入第1个数
const STATE_WAIT_2 = 'WAIT_2';               // 已按+，等待第2个数
const STATE_INPUT_2 = 'INPUT_2';             // 输入第2个数
const STATE_SHOW_SUM = 'SHOW_SUM';           // 已按=，显示前两数之和
const STATE_MAGIC_MODE = 'MAGIC_MODE';       // 魔术模式：逐位显示第3个数
const STATE_MAGIC_READY = 'MAGIC_READY';     // 第3个数显示完毕，等待最终结果
const STATE_FINISHED = 'FINISHED';           // 显示最终结果

// 全局变量
let state = STATE_INIT;
let currentDisplay = '0';
let firstNum = 0;
let secondNum = 0;
let sumNum = 0;
let targetNum = 0;
let magicNumStr = '';
let magicIndex = 0;

// DOM元素
const displayEl = document.getElementById('main-display');
const historyEl = document.getElementById('history-display');

// 初始化
document.addEventListener('DOMContentLoaded', () => {
    updateDisplay();
    bindEvents();
});

// 绑定事件
function bindEvents() {
    const keys = document.querySelectorAll('.key');
    keys.forEach(key => {
        key.addEventListener('click', (e) => {
            handleKey(e.target);
            
            // 添加按键动画
            key.classList.add('active');
            setTimeout(() => key.classList.remove('active'), 100);
        });
    });
}

// 核心处理函数
function handleKey(key) {
    const action = key.dataset.action;
    const value = key.dataset.value;

    // 魔术模式拦截：除了最后一步的=号，其他按键都触发逐位显示
    if (state === STATE_MAGIC_MODE) {
        handleMagicStep();
        return;
    }
    
    if (state === STATE_MAGIC_READY) {
        if (action === 'calculate' || value === '=') {
            showFinalResult();
        } else {
            // 如果按了其他键，继续保持或者视作误触，这里为了流畅性，再次触发MagicStep可能会溢出
            // 或者重新开始输入？通常魔术到这一步只需等待=
            // 为防止穿帮，忽略其他按键或继续显示最后一位
        }
        return;
    }

    // 常规计算器逻辑
    if (value !== undefined) {
        handleNumber(value);
    } else if (action === 'add') {
        handleAdd();
    } else if (action === 'calculate') {
        handleEqual();
    } else if (action === 'clear') {
        resetCalculator();
    } else if (action === 'backspace') {
        handleBackspace();
    }
}

// 处理数字输入
function handleNumber(num) {
    if (state === STATE_INIT || state === STATE_FINISHED) {
        currentDisplay = num;
        state = STATE_INPUT_1;
    } else if (state === STATE_INPUT_1) {
        currentDisplay = currentDisplay === '0' ? num : currentDisplay + num;
    } else if (state === STATE_WAIT_2) {
        currentDisplay = num;
        state = STATE_INPUT_2;
    } else if (state === STATE_INPUT_2) {
        currentDisplay = currentDisplay === '0' ? num : currentDisplay + num;
    } else if (state === STATE_SHOW_SUM) {
        // 显示和之后直接输入数字，视为新一轮计算
        currentDisplay = num;
        state = STATE_INPUT_1;
        firstNum = 0;
        secondNum = 0;
    }
    updateDisplay();
}

// 处理加号
function handleAdd() {
    if (state === STATE_INPUT_1) {
        firstNum = parseInt(currentDisplay) || 0;
        state = STATE_WAIT_2;
        // 可以在history显示 "Num1 +"
        historyEl.textContent = `${firstNum} +`;
    } else if (state === STATE_INPUT_2) {
        // 连续运算：先计算前面的
        secondNum = parseInt(currentDisplay) || 0;
        sumNum = firstNum + secondNum;
        currentDisplay = sumNum.toString();
        firstNum = sumNum; // 将和作为新的第一个数
        state = STATE_WAIT_2;
        historyEl.textContent = `${firstNum} +`;
    } else if (state === STATE_SHOW_SUM) {
        // === 关键逻辑：进入魔术模式 ===
        enterMagicMode();
    }
    // 如果是INIT状态按+，忽略或视作0+
}

// 处理等号
function handleEqual() {
    if (state === STATE_INPUT_2) {
        secondNum = parseInt(currentDisplay) || 0;
        sumNum = firstNum + secondNum;
        currentDisplay = sumNum.toString();
        state = STATE_SHOW_SUM;
        historyEl.textContent = `${firstNum} + ${secondNum} =`;
        updateDisplay();
    }
}

// 进入魔术模式
function enterMagicMode() {
    // 1. 获取当前时间生成目标值
    const now = new Date();
    // 格式要求：
    // 月份：1-2位（不补0）
    // 日期：严格2位（补0）
    // 小时：严格2位（补0）
    // 分钟：严格2位（补0）
    const month = now.getMonth() + 1;
    const date = String(now.getDate()).padStart(2, '0');
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    
    const targetStr = `${month}${date}${hours}${minutes}`;
    targetNum = parseInt(targetStr);
    
    // 2. 计算第三个加数 (目标值 - 前两数之和)
    // 注意：sumNum在handleEqual中已计算
    let magicNum = targetNum - sumNum;
    magicNumStr = magicNum.toString();
    
    console.log(`Target: ${targetNum}, Sum: ${sumNum}, Magic: ${magicNum}`);
    
    // 3. 状态切换
    state = STATE_MAGIC_MODE;
    magicIndex = 0;
    
    // 4. 界面反馈：通常计算器按+后数字不变，或者闪烁
    // 这里保持显示 SumNum，等待下一次按键触发逐位显示
    historyEl.textContent = ''; // 清空历史，增加神秘感
}

// 处理魔术模式下的按键（逐位显示）
function handleMagicStep() {
    // 第一次点击，清除之前的和，显示第一位
    if (magicIndex === 0) {
        currentDisplay = '';
    }
    
    if (magicIndex < magicNumStr.length) {
        currentDisplay += magicNumStr[magicIndex];
        magicIndex++;
        updateDisplay();
    }
    
    // 如果显示完了
    if (magicIndex >= magicNumStr.length) {
        state = STATE_MAGIC_READY;
    }
}

// 显示最终结果
function showFinalResult() {
    currentDisplay = targetNum.toString();
    state = STATE_FINISHED;
    updateDisplay();
    // 可选：加个特效？
}

// 重置
function resetCalculator() {
    state = STATE_INIT;
    currentDisplay = '0';
    firstNum = 0;
    secondNum = 0;
    sumNum = 0;
    historyEl.textContent = '';
    updateDisplay();
}

// 退格
function handleBackspace() {
    if (state === STATE_MAGIC_MODE || state === STATE_MAGIC_READY || state === STATE_FINISHED) return;
    
    if (currentDisplay.length > 1) {
        currentDisplay = currentDisplay.slice(0, -1);
    } else {
        currentDisplay = '0';
    }
    updateDisplay();
}

// 更新显示
function updateDisplay() {
    displayEl.textContent = currentDisplay;
    
    // 动态调整字体大小
    if (currentDisplay.length > 10) {
        displayEl.style.fontSize = '2rem';
    } else if (currentDisplay.length > 7) {
        displayEl.style.fontSize = '3rem';
    } else {
        displayEl.style.fontSize = '4rem';
    }
}
