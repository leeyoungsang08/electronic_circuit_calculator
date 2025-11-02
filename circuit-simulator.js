// 전자회로 계산기 (Electronic Circuit Calculator)
// 확장 가능한 모듈 구조

// 전역 변수
let currentCircuit = 'RC';
let chart = null;
let energyChart = null;
let compareChart = null;
let circuitData = {};
let savedCompareData = null;
let animationFrameId = null;

// 모드 상태
const modes = {
    simulation: false,
    compare: false,
    quiz: false,
    sound: true
};

// DOM 요소 참조
const parameterInputs = document.getElementById('parameterInputs');
const simulateBtn = document.getElementById('simulateBtn');
const randomizeBtn = document.getElementById('randomizeBtn');
const resultsSection = document.getElementById('resultsSection');
const circuitInfoDiv = document.getElementById('circuitInfo');
const energyGraphContainer = document.getElementById('energyGraphContainer');
const formulaDisplay = document.getElementById('formulaDisplay');
const formulaContent = document.getElementById('formulaContent');
const resultCards = document.getElementById('resultCards');
const compareSection = document.getElementById('compareSection');
const quizSection = document.getElementById('quizSection');
const tooltip = document.getElementById('tooltip');

// Tooltip 설명 데이터
const tooltipData = {
    'R': '저항(Resistance): 전류의 흐름을 제한하는 소자. 단위: Ω (옴)',
    'L': '인덕터(Inductor): 자기장에 에너지를 저장하는 소자. 단위: H (헨리)',
    'C': '커패시터(Capacitor): 전기장에 에너지를 저장하는 소자. 단위: F (패럿)',
    'V0': '초기 전압: 회로에 처음 인가되는 전압 값',
    'I0': '초기 전류: 회로에 처음 흐르는 전류 값',
    'Is': '포화 전류: 다이오드의 역방향 포화 전류',
    'n': '이상계수: 다이오드의 이상성을 나타내는 계수 (일반적으로 1~2)',
    'Vt': '열전압: kT/q, 실온에서 약 26mV',
    'fmin': '주파수 범위 최소값',
    'fmax': '주파수 범위 최대값'
};

// ============================================================================
// 회로 설정 정의 (확장 가능한 구조)
// ============================================================================
const circuitConfigs = {
    RC: {
        name: 'RC 회로',
        inputs: [
            { id: 'R', label: '저항 R (Ω)', type: 'number', value: 1000, min: 1, max: 10000, step: 1 },
            { id: 'C', label: '커패시터 C (F)', type: 'number', value: 0.0001, min: 0.000001, max: 0.1, step: 0.000001 },
            { id: 'V0', label: '초기 전압 V₀ (V)', type: 'number', value: 5, min: 0, max: 50, step: 0.1 }
        ],
        calculate: calculateRC,
        visualize: visualizeRC,
        formula: 'E_C(t) = \\frac{1}{2}CV^2(t)',
        resultsTitle: 'RC 회로 시간응답'
    },
    RL: {
        name: 'RL 회로',
        inputs: [
            { id: 'R', label: '저항 R (Ω)', type: 'number', value: 1000, min: 1, max: 10000, step: 1 },
            { id: 'L', label: '인덕터 L (H)', type: 'number', value: 0.01, min: 0.0001, max: 1, step: 0.0001 },
            { id: 'I0', label: '초기 전류 I₀ (A)', type: 'number', value: 0.005, min: 0.0001, max: 0.1, step: 0.0001 }
        ],
        calculate: calculateRL,
        visualize: visualizeRL,
        formula: 'E_L(t) = \\frac{1}{2}LI^2(t)',
        resultsTitle: 'RL 회로 시간응답'
    },
    RLC: {
        name: 'RLC 회로',
        inputs: [
            { id: 'R', label: '저항 R (Ω)', type: 'number', value: 100, min: 1, max: 10000, step: 1 },
            { id: 'L', label: '인덕터 L (H)', type: 'number', value: 0.01, min: 0.0001, max: 1, step: 0.0001 },
            { id: 'C', label: '커패시터 C (F)', type: 'number', value: 0.0001, min: 0.000001, max: 0.1, step: 0.000001 },
            { id: 'V0', label: '초기 전압 V₀ (V)', type: 'number', value: 5, min: 0, max: 50, step: 0.1 }
        ],
        calculate: calculateRLC,
        visualize: visualizeRLC,
        formula: 'E_{total}(t) = \\frac{1}{2}CV^2 + \\frac{1}{2}LI^2',
        resultsTitle: 'RLC 회로 시간응답'
    },
    DIODE: {
        name: '다이오드 회로',
        inputs: [
            { id: 'Is', label: '포화 전류 Is (A)', type: 'number', value: 1e-12, min: 1e-15, step: 1e-15 },
            { id: 'n', label: '이상계수 n', type: 'number', value: 1, min: 0.5, step: 0.1 },
            { id: 'Vt', label: '열전압 Vt (V)', type: 'number', value: 0.025, min: 0.001, step: 0.001 },
            { id: 'Vmin', label: '전압 범위 최소 (V)', type: 'number', value: 0, min: 0, step: 0.1 },
            { id: 'Vmax', label: '전압 범위 최대 (V)', type: 'number', value: 10, min: 0, step: 0.1 }
        ],
        calculate: calculateDiode,
        visualize: visualizeDiode,
        formula: 'I = I_s\\left(e^{\\frac{V}{nV_t}} - 1\\right)',
        resultsTitle: '다이오드 I-V 특성'
    },
    RESONANCE: {
        name: '공진 회로',
        inputs: [
            { id: 'R', label: '저항 R (Ω)', type: 'number', value: 10, min: 1, max: 10000, step: 1 },
            { id: 'L', label: '인덕터 L (H)', type: 'number', value: 0.001, min: 0.0001, max: 1, step: 0.0001 },
            { id: 'C', label: '커패시터 C (F)', type: 'number', value: 0.000001, min: 0.000001, max: 0.1, step: 0.000001 }
        ],
        calculate: calculateResonance,
        visualize: visualizeResonance,
        formula: 'f_0 = \\frac{1}{2\\pi\\sqrt{LC}}, \\quad Q = \\frac{1}{R}\\sqrt{\\frac{L}{C}}',
        resultsTitle: '공진 회로 Bode Plot'
    },
    IMPEDANCE: {
        name: '임피던스 계산기',
        inputs: [
            { id: 'R', label: '저항 R (Ω)', type: 'number', value: 100, min: 1, max: 10000, step: 1 },
            { id: 'L', label: '인덕터 L (H)', type: 'number', value: 0.001, min: 0.0001, max: 1, step: 0.0001 },
            { id: 'C', label: '커패시터 C (F)', type: 'number', value: 0.000001, min: 0.000001, max: 0.1, step: 0.000001 },
            { id: 'fmin', label: '주파수 범위 최소 (Hz)', type: 'number', value: 10, min: 1, max: 1000, step: 1 },
            { id: 'fmax', label: '주파수 범위 최대 (Hz)', type: 'number', value: 100000, min: 1000, max: 1000000, step: 100 }
        ],
        calculate: calculateImpedance,
        visualize: visualizeImpedance,
        formula: '|Z| = \\sqrt{R^2 + \\left(\\omega L - \\frac{1}{\\omega C}\\right)^2}, \\quad \\phi = \\tan^{-1}\\left(\\frac{\\omega L - 1/(\\omega C)}{R}\\right)',
        resultsTitle: '임피던스 분석'
    }
};

// ============================================================================
// 초기화 및 이벤트 리스너
// ============================================================================
document.addEventListener('DOMContentLoaded', () => {
    loadFromLocalStorage();
    setupEventListeners();
    switchCircuit(currentCircuit);
});

function setupEventListeners() {
    // 회로 타입 버튼들
    document.querySelectorAll('.circuit-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const circuitType = btn.getAttribute('data-circuit') || e.target.closest('.circuit-btn')?.getAttribute('data-circuit');
            if (circuitType && circuitConfigs[circuitType]) {
                switchCircuit(circuitType);
                if (modes.sound) playClickSound();
            }
        });
    });
    
    // 모드 토글
    document.getElementById('simulationMode')?.addEventListener('change', (e) => {
        modes.simulation = e.target.checked;
    });
    
    document.getElementById('compareMode')?.addEventListener('change', (e) => {
        modes.compare = e.target.checked;
        compareSection.style.display = e.target.checked ? 'block' : 'none';
    });
    
    document.getElementById('quizMode')?.addEventListener('change', (e) => {
        modes.quiz = e.target.checked;
        quizSection.style.display = e.target.checked ? 'block' : 'none';
        if (e.target.checked) {
            restoreQuizUI();
            initializeQuiz();
        }
    });
    
    document.getElementById('soundMode')?.addEventListener('change', (e) => {
        modes.sound = e.target.checked;
    });
    
    // 테마 전환
    document.querySelectorAll('.theme-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const theme = btn.getAttribute('data-theme');
            switchTheme(theme);
            document.querySelectorAll('.theme-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
        });
    });
    
    // 버튼 이벤트
    simulateBtn.addEventListener('click', runSimulation);
    randomizeBtn?.addEventListener('click', randomizeParameters);
    document.getElementById('saveForCompareBtn')?.addEventListener('click', saveForCompare);
    document.getElementById('clearCompareBtn')?.addEventListener('click', clearCompare);
    document.getElementById('nextQuizBtn')?.addEventListener('click', nextQuiz);
}

// 회로 타입 변경
function switchCircuit(circuitType) {
    currentCircuit = circuitType;
    const config = circuitConfigs[circuitType];
    
    // 버튼 활성화
    document.querySelectorAll('.circuit-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    document.querySelector(`[data-circuit="${circuitType}"]`)?.classList.add('active');
    
    // 입력 필드 생성
    createInputFields(config.inputs);
    
    // 결과 섹션 숨기기
    resultsSection.style.display = 'none';
    
    // 퀴즈 모드가 활성화되어 있으면 퀴즈 초기화
    if (modes.quiz && quizSection && quizSection.style.display !== 'none') {
        restoreQuizUI();
        initializeQuiz();
    }
    
    saveToLocalStorage();
}

// 입력 필드 동적 생성 (Slider 포함)
function createInputFields(inputs) {
    parameterInputs.innerHTML = '';
    
    inputs.forEach(input => {
        const div = document.createElement('div');
        div.className = 'input-group';
        
        const label = document.createElement('label');
        label.htmlFor = input.id;
        
        // 아이콘 및 단위 추가
        const labelContent = document.createElement('span');
        labelContent.style.display = 'flex';
        labelContent.style.alignItems = 'center';
        labelContent.style.gap = '8px';
        
        const icon = getInputIcon(input.id);
        if (icon) {
            const iconSpan = document.createElement('span');
            iconSpan.className = 'input-icon';
            iconSpan.textContent = icon;
            labelContent.appendChild(iconSpan);
        }
        
        const textSpan = document.createElement('span');
        textSpan.textContent = input.label;
        labelContent.appendChild(textSpan);
        
        if (tooltipData[input.id]) {
            const tooltipIcon = document.createElement('span');
            tooltipIcon.className = 'tooltip-icon';
            tooltipIcon.textContent = '?';
            tooltipIcon.addEventListener('mouseenter', (e) => showTooltip(e, tooltipData[input.id]));
            tooltipIcon.addEventListener('mouseleave', hideTooltip);
            labelContent.appendChild(tooltipIcon);
        }
        
        label.appendChild(labelContent);
        
        // parameter-box 컨테이너 생성
        const parameterBox = document.createElement('div');
        parameterBox.className = 'parameter-box';
        
        // 입력 필드 래퍼
        const wrapper = document.createElement('div');
        wrapper.className = 'input-wrapper';
        
        // 슬라이더 범위 설정
        const getSliderRange = (id) => {
            const ranges = {
                'R': { min: 1, max: 10000, step: 1 },
                'L': { min: 0.0001, max: 1, step: 0.0001 },
                'C': { min: 0.000001, max: 0.1, step: 0.000001 },
                'V0': { min: 0, max: 50, step: 0.1 },
                'I0': { min: 0.0001, max: 0.1, step: 0.0001 },
                'Is': { min: 1e-15, max: 1e-10, step: 1e-15 },
                'n': { min: 0.5, max: 2, step: 0.1 },
                'Vt': { min: 0.001, max: 0.1, step: 0.001 },
                'Vmin': { min: 0, max: 10, step: 0.1 },
                'Vmax': { min: 0, max: 10, step: 0.1 },
                'fmin': { min: 1, max: 1000, step: 1 },
                'fmax': { min: 1000, max: 1000000, step: 100 }
            };
            return ranges[id] || { min: input.min || 0.0001, max: input.max || 1000, step: input.step || 0.1 };
        };
        
        let element;
        if (input.type === 'select') {
            element = document.createElement('select');
            element.id = input.id;
            input.options.forEach(opt => {
                const option = document.createElement('option');
                option.value = opt;
                option.textContent = opt;
                if (opt === input.value) option.selected = true;
                element.appendChild(option);
            });
            wrapper.appendChild(element);
        } else {
            // 모든 number 입력에 슬라이더 추가
            const sliderRange = getSliderRange(input.id);
            
            // Slider 추가
            const slider = document.createElement('input');
            slider.type = 'range';
            slider.id = input.id + '_slider';
            slider.className = 'parameter-slider';
            slider.min = sliderRange.min;
            slider.max = sliderRange.max;
            slider.step = sliderRange.step;
            slider.value = input.value || sliderRange.min;
            
            const valueDisplay = document.createElement('span');
            valueDisplay.className = 'slider-value';
            valueDisplay.textContent = formatValue(input.value || sliderRange.min, input.id);
            
            // 숫자 입력 필드
            element = document.createElement('input');
            element.type = input.type || 'number';
            element.id = input.id;
            element.className = 'parameter-input';
            element.value = input.value || '';
            element.min = sliderRange.min;
            element.max = sliderRange.max;
            element.step = sliderRange.step;
            if (input.placeholder) element.placeholder = input.placeholder;
            
            // Slider 값 변경 시 → Number 입력 업데이트
            slider.addEventListener('input', (e) => {
                const value = parseFloat(e.target.value);
                element.value = value;
                valueDisplay.textContent = formatValue(value, input.id);
                saveToLocalStorage();
                // 실시간 업데이트 (디바운싱)
                clearTimeout(element._updateTimeout);
                element._updateTimeout = setTimeout(() => {
                    if (modes.simulation) runSimulation();
                }, 300);
            });
            
            // Number 입력 값 변경 시 → Slider 업데이트
            element.addEventListener('input', (e) => {
                let value = parseFloat(e.target.value);
                // 전압 범위 음수 보정
                if ((input.id === 'Vmin' || input.id === 'Vmax') && value < 0) {
                    value = 0;
                    element.value = 0;
                }
                if (!isNaN(value) && value >= sliderRange.min && value <= sliderRange.max) {
                    slider.value = value;
                    valueDisplay.textContent = formatValue(value, input.id);
                }
                saveToLocalStorage();
            });
            
            // Slider 값 변경 시에도 음수 보정
            slider.addEventListener('input', (e) => {
                let value = parseFloat(e.target.value);
                if ((input.id === 'Vmin' || input.id === 'Vmax') && value < 0) {
                    value = 0;
                    slider.value = 0;
                }
            });
            
            // 슬라이더 컨테이너 생성
            const sliderContainer = document.createElement('div');
            sliderContainer.className = 'slider-container';
            sliderContainer.appendChild(slider);
            sliderContainer.appendChild(valueDisplay);
            
            wrapper.appendChild(element);
            wrapper.appendChild(sliderContainer);
        }
        
        element.addEventListener('input', saveToLocalStorage);
        
        // parameter-box에 요소 추가
        parameterBox.appendChild(label);
        parameterBox.appendChild(wrapper);
        
        // input-group에 parameter-box 추가
        div.appendChild(parameterBox);
        parameterInputs.appendChild(div);
    });
    
    // 저장된 값 복원
    loadParameterValues();
}

// 입력 아이콘 반환
function getInputIcon(id) {
    const icons = {
        'R': '⚡',
        'L': '🌀',
        'C': '🔋',
        'V0': '📊',
        'I0': '📈',
        'Is': '🔷',
        'n': '🔢',
        'Vt': '🌡️',
        'Vmin': '⬇️',
        'Vmax': '⬆️',
        'fmin': '🔽',
        'fmax': '🔼'
    };
    return icons[id] || '';
}

// 값 포맷팅
function formatValue(value, id) {
    const num = parseFloat(value);
    if (isNaN(num)) return value;
    
    if (id === 'R') return num.toFixed(0) + ' Ω';
    if (id === 'L') {
        if (num < 0.001) return (num * 1000000).toFixed(0) + ' µH';
        if (num < 1) return (num * 1000).toFixed(2) + ' mH';
        return num.toFixed(3) + ' H';
    }
    if (id === 'C') {
        if (num < 0.000001) return (num * 1000000000).toFixed(0) + ' nF';
        if (num < 0.001) return (num * 1000000).toFixed(2) + ' µF';
        if (num < 1) return (num * 1000).toFixed(3) + ' mF';
        return num.toFixed(4) + ' F';
    }
    return num.toExponential(2);
}

// 저장된 파라미터 값 로드
function loadParameterValues() {
    if (circuitData.parameters) {
        Object.keys(circuitData.parameters).forEach(key => {
            const input = document.getElementById(key);
            if (input && circuitData.parameters[key] !== undefined) {
                input.value = circuitData.parameters[key];
            }
        });
    }
}

// ============================================================================
// 시뮬레이션 실행
// ============================================================================
function runSimulation() {
    const config = circuitConfigs[currentCircuit];
    if (!config || !config.calculate) {
        alert('이 회로 타입은 아직 구현되지 않았습니다.');
        return;
    }
    
    // 입력값 수집
    const parameters = {};
    config.inputs.forEach(input => {
        const element = document.getElementById(input.id);
        if (element) {
            const value = parseFloat(element.value);
            if (isNaN(value) || value < 0) {
                alert(`${input.label} 값을 올바르게 입력해주세요.`);
                throw new Error('Invalid input');
            }
            parameters[input.id] = value;
        }
    });
    
    // 데이터 저장
    circuitData = {
        mode: currentCircuit,
        parameters: parameters
    };
    saveToLocalStorage();
    
    try {
        // 버튼 비활성화 및 상태 표시
        simulateBtn.disabled = true;
        randomizeBtn.disabled = true;
        const statusDiv = document.getElementById('simulationStatus');
        if (statusDiv) {
            statusDiv.style.display = 'flex';
        }
        
        // 계산 수행
        const results = config.calculate(parameters);
        circuitData.results = results;
        
        // 시각화 (애니메이션 모드 고려)
        if (modes.simulation) {
            visualizeWithAnimation(results, parameters, config, () => {
                // 애니메이션 완료 후 콜백
                simulateBtn.disabled = false;
                randomizeBtn.disabled = false;
                if (statusDiv) {
                    statusDiv.style.display = 'none';
                }
            });
        } else {
            config.visualize(results, parameters);
            simulateBtn.disabled = false;
            randomizeBtn.disabled = false;
            if (statusDiv) {
                statusDiv.style.display = 'none';
            }
        }
        
        // 공식 표시
        displayFormula(config.formula);
        
        // 계산 결과 표시
        displayResults(results, parameters);
        
        // 결과 카드 표시
        displayResultCards(results, parameters);
        
        // 비교 모드 업데이트
        if (modes.compare && savedCompareData) {
            updateCompareChart();
        }
        
        // 결과 섹션 표시
        resultsSection.style.display = 'block';
        resultsSection.scrollIntoView({ behavior: 'smooth' });
        
        // 소리 효과
        if (currentCircuit === 'RESONANCE' && results.f0 && modes.sound) {
            setTimeout(() => playResonanceSound(results.f0), 500);
        }
        if (currentCircuit === 'DIODE' && modes.sound) {
            setTimeout(() => playClickSound(), 300);
        }
    } catch (error) {
        console.error('시뮬레이션 오류:', error);
        alert('시뮬레이션 실행 중 오류가 발생했습니다: ' + error.message);
        simulateBtn.disabled = false;
        randomizeBtn.disabled = false;
        const statusDiv = document.getElementById('simulationStatus');
        if (statusDiv) {
            statusDiv.style.display = 'none';
        }
    }
}

// ============================================================================
// RC 회로 계산 및 시각화
// ============================================================================
function calculateRC(params) {
    const { R, C, V0 } = params;
    const tau = R * C;
    const maxTime = 5 * tau;
    const numPoints = 1000;
    
    const time = [];
    const voltage = [];
    const energy = [];
    
    for (let i = 0; i <= numPoints; i++) {
        const t = (i / numPoints) * maxTime;
        const v = V0 * (1 - Math.exp(-t / tau));
        const e = 0.5 * C * v * v;
        
        time.push(t);
        voltage.push(v);
        energy.push(e);
    }
    
    return { time, voltage, energy, tau, maxEnergy: 0.5 * C * V0 * V0 };
}

function visualizeRC(results, params) {
    const { R, C, V0 } = params;
    
    // 메인 그래프 (전압)
    visualizeMainChart(results.time, results.voltage, '전압 V(t) (V)', '시간 (ms)', 'RC 회로 시간응답');
    
    // 에너지 그래프
    visualizeEnergyChart(
        results.time,
        [{ label: '커패시터 에너지 E_C (J)', data: results.energy, color: 'rgb(255, 99, 132)' }],
        '커패시터 저장 에너지',
        '시간 (ms)',
        '에너지 (J)'
    );
    
    // 결과 정보
    const info = `
        <div class="info-item"><strong>시정수 (τ = RC):</strong> ${results.tau.toExponential(3)} s</div>
        <div class="info-item"><strong>최대 저장 에너지:</strong> ${results.maxEnergy.toExponential(3)} J</div>
    `;
    displayInfo(info);
}

// ============================================================================
// RL 회로 계산 및 시각화
// ============================================================================
function calculateRL(params) {
    const { R, L, I0 } = params;
    const tau = L / R;
    const maxTime = 5 * tau;
    const numPoints = 1000;
    
    const time = [];
    const current = [];
    const energy = [];
    
    for (let i = 0; i <= numPoints; i++) {
        const t = (i / numPoints) * maxTime;
        const i_t = I0 * (1 - Math.exp(-R * t / L));
        const e = 0.5 * L * i_t * i_t;
        
        time.push(t);
        current.push(i_t);
        energy.push(e);
    }
    
    return { time, current, energy, tau };
}

function visualizeRL(results, params) {
    const { L } = params;
    
    // 메인 그래프 (전류)
    visualizeMainChart(results.time, results.current, '전류 I(t) (A)', '시간 (ms)', 'RL 회로 시간응답');
    
    // 에너지 그래프
    visualizeEnergyChart(
        results.time,
        [{ label: '인덕터 에너지 E_L (J)', data: results.energy, color: 'rgb(54, 162, 235)' }],
        '인덕터 저장 에너지',
        '시간 (ms)',
        '에너지 (J)'
    );
    
    const info = `
        <div class="info-item"><strong>시정수 (τ = L/R):</strong> ${results.tau.toExponential(3)} s</div>
    `;
    displayInfo(info);
}

// ============================================================================
// RLC 회로 계산 및 시각화
// ============================================================================
function calculateRLC(params) {
    const { R, L, C, V0 } = params;
    const wn = 1 / Math.sqrt(L * C);
    const zeta = (R / 2) * Math.sqrt(C / L);
    const tau = 1 / wn;
    const maxTime = 5 * tau;
    const numPoints = 1000;
    
    const time = [];
    const voltage = [];
    const current = [];
    const energyC = [];
    const energyL = [];
    const energyTotal = [];
    
    // 먼저 전압 계산
    for (let i = 0; i <= numPoints; i++) {
        const t = (i / numPoints) * maxTime;
        let v;
        
        if (zeta < 1) {
            const wd = wn * Math.sqrt(1 - zeta * zeta);
            v = V0 * (1 - Math.exp(-zeta * wn * t) * Math.cos(wd * t));
        } else if (zeta === 1) {
            v = V0 * (1 - Math.exp(-wn * t) * (1 + wn * t));
        } else {
            const alpha1 = -zeta * wn + wn * Math.sqrt(zeta * zeta - 1);
            const alpha2 = -zeta * wn - wn * Math.sqrt(zeta * zeta - 1);
            const A1 = V0 * alpha2 / (alpha2 - alpha1);
            const A2 = V0 * alpha1 / (alpha1 - alpha2);
            v = V0 + A1 * Math.exp(alpha1 * t) + A2 * Math.exp(alpha2 * t);
        }
        
        time.push(t);
        voltage.push(v);
    }
    
    // 전류 계산 (수치 미분)
    for (let i = 0; i <= numPoints; i++) {
        let i_t;
        if (i === 0) {
            const dt = time[1] - time[0];
            i_t = C * (voltage[1] - voltage[0]) / dt;
        } else if (i === numPoints) {
            const dt = time[numPoints] - time[numPoints - 1];
            i_t = C * (voltage[numPoints] - voltage[numPoints - 1]) / dt;
        } else {
            const dt = time[i + 1] - time[i - 1];
            i_t = C * (voltage[i + 1] - voltage[i - 1]) / dt;
        }
        current.push(i_t);
        
        const ec = 0.5 * C * voltage[i] * voltage[i];
        const el = 0.5 * L * i_t * i_t;
        energyC.push(ec);
        energyL.push(el);
        energyTotal.push(ec + el);
    }
    
    return { time, voltage, current, energyC, energyL, energyTotal, wn, zeta };
}

function visualizeRLC(results, params) {
    const { R, L, C } = params;
    
    // 메인 그래프 (전압)
    visualizeMainChart(results.time, results.voltage, '전압 V(t) (V)', '시간 (ms)', 'RLC 회로 시간응답');
    
    // 에너지 그래프 (3개 곡선)
    visualizeEnergyChart(
        results.time,
        [
            { label: '커패시터 에너지 E_C (J)', data: results.energyC, color: 'rgb(255, 99, 132)' },
            { label: '인덕터 에너지 E_L (J)', data: results.energyL, color: 'rgb(54, 162, 235)' },
            { label: '총 에너지 E_total (J)', data: results.energyTotal, color: 'rgb(75, 192, 192)' }
        ],
        'RLC 회로 에너지 분석',
        '시간 (ms)',
        '에너지 (J)'
    );
    
    const wd = results.zeta < 1 ? results.wn * Math.sqrt(1 - results.zeta * results.zeta) : 0;
    const info = `
        <div class="info-item"><strong>고유진동수 (ωₙ):</strong> ${results.wn.toExponential(3)} rad/s</div>
        <div class="info-item"><strong>감쇠비 (ζ):</strong> ${results.zeta.toFixed(3)}</div>
        ${wd > 0 ? `<div class="info-item"><strong>감쇠 진동수 (ωₐ):</strong> ${wd.toExponential(3)} rad/s</div>` : ''}
    `;
    displayInfo(info);
}

// ============================================================================
// 다이오드 회로 계산 및 시각화
// ============================================================================
function calculateDiode(params) {
    let { Is, n, Vt, Vmin, Vmax } = params;
    // 전압 범위 음수 보정
    if (Vmin < 0) Vmin = 0;
    if (Vmax < 0) Vmax = 10;
    if (Vmax < Vmin) Vmax = Vmin + 0.1;
    
    const numPoints = 500;
    
    const voltage = [];
    const current = [];
    
    for (let i = 0; i <= numPoints; i++) {
        const v = Vmin + (i / numPoints) * (Vmax - Vmin);
        const i_val = Is * (Math.exp(v / (n * Vt)) - 1);
        
        voltage.push(v);
        current.push(i_val);
    }
    
    return { voltage, current, Is, n, Vt };
}

function visualizeDiode(results, params) {
    // 메인 그래프 (I-V 특성)
    const ctx = document.getElementById('responseChart').getContext('2d');
    
    if (chart) chart.destroy();
    
    chart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: results.voltage.map(v => v.toFixed(3)),
            datasets: [
                {
                    label: '순방향 전류 (A)',
                    data: results.current.map((i, idx) => results.voltage[idx] >= 0 ? i : null),
                    borderColor: 'rgb(255, 99, 132)',
                    backgroundColor: 'rgba(255, 99, 132, 0.1)',
                    borderWidth: 2,
                    fill: true,
                    pointRadius: 0,
                    spanGaps: true
                },
                {
                    label: '역방향 전류 (A)',
                    data: results.current.map((i, idx) => results.voltage[idx] < 0 ? i : null),
                    borderColor: 'rgb(54, 162, 235)',
                    backgroundColor: 'rgba(54, 162, 235, 0.1)',
                    borderWidth: 2,
                    fill: true,
                    pointRadius: 0,
                    spanGaps: true
                }
            ]
        },
        options: {
            responsive: true,
            aspectRatio: 2,
            plugins: {
                title: {
                    display: true,
                    text: '다이오드 I-V 특성',
                    font: { size: 18, weight: 'bold' }
                },
                legend: { display: true, position: 'top' },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            if (context.parsed.y !== null) {
                                return `${context.dataset.label}: ${context.parsed.y.toExponential(3)} A`;
                            }
                            return '';
                        }
                    }
                }
            },
            scales: {
                x: {
                    title: { display: true, text: '전압 V (V)', font: { size: 14, weight: 'bold' } },
                    ticks: { maxTicksLimit: 10 }
                },
                y: {
                    title: { display: true, text: '전류 I (A)', font: { size: 14, weight: 'bold' } },
                    type: 'logarithmic',
                    ticks: {
                        callback: function(value) {
                            if (value === 0) return '0';
                            return value.toExponential(2);
                        }
                    }
                }
            }
        }
    });
    
    // 에너지 그래프 숨기기
    energyGraphContainer.style.display = 'none';
    
    const info = `
        <div class="info-item"><strong>포화 전류 (Is):</strong> ${results.Is.toExponential(3)} A</div>
        <div class="info-item"><strong>이상계수 (n):</strong> ${results.n.toFixed(3)}</div>
        <div class="info-item"><strong>열전압 (Vt):</strong> ${results.Vt.toFixed(3)} V</div>
    `;
    displayInfo(info);
}

// ============================================================================
// 공진 회로 계산 및 시각화
// ============================================================================
function calculateResonance(params) {
    const { R, L, C } = params;
    const f0 = 1 / (2 * Math.PI * Math.sqrt(L * C));
    const deltaF = R / (2 * Math.PI * L);
    const Q = f0 / deltaF;
    
    // 주파수 범위: f0 중심으로 ±5배
    const fmin = f0 / 10;
    const fmax = f0 * 10;
    const numPoints = 1000;
    
    const frequency = [];
    const magnitude = [];
    
    for (let i = 0; i <= numPoints; i++) {
        const f = fmin * Math.pow(fmax / fmin, i / numPoints);
        const w = 2 * Math.PI * f;
        const Z = Math.sqrt(R * R + Math.pow(w * L - 1 / (w * C), 2));
        const H = R / Z; // 전달 함수 크기
        const H_dB = 20 * Math.log10(H);
        
        frequency.push(f);
        magnitude.push(H_dB);
    }
    
    return { frequency, magnitude, f0, deltaF, Q };
}

function visualizeResonance(results, params) {
    const ctx = document.getElementById('responseChart').getContext('2d');
    
    if (chart) chart.destroy();
    
    // 주파수를 kHz로 변환한 라벨 (로그 스케일을 위해 숫자로 유지)
    const frequencyLabels = results.frequency.map(f => f / 1000);
    
    chart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: frequencyLabels,
            datasets: [{
                label: '|H(f)| (dB)',
                data: results.magnitude,
                borderColor: 'rgb(102, 126, 234)',
                backgroundColor: 'rgba(102, 126, 234, 0.1)',
                borderWidth: 2,
                fill: true,
                pointRadius: 0
            }]
        },
        options: {
            responsive: true,
            aspectRatio: 2,
            interaction: {
                intersect: false,
                mode: 'index'
            },
            plugins: {
                title: {
                    display: true,
                    text: '공진 회로 Bode Plot',
                    font: { size: 18, weight: 'bold' }
                },
                legend: { display: true, position: 'top' },
                tooltip: {
                    callbacks: {
                        title: function(context) {
                            return `주파수: ${context[0].label} kHz`;
                        },
                        label: function(context) {
                            return `|H(f)|: ${context.parsed.y.toFixed(2)} dB`;
                        }
                    }
                }
            },
            scales: {
                x: {
                    title: { display: true, text: '주파수 (kHz)', font: { size: 14, weight: 'bold' } },
                    type: 'logarithmic',
                    ticks: {
                        callback: function(value) {
                            return value.toFixed(1) + ' kHz';
                        }
                    }
                },
                y: {
                    title: { display: true, text: '|H(f)| (dB)', font: { size: 14, weight: 'bold' } }
                }
            }
        },
        plugins: [{
            id: 'resonanceLine',
            afterDraw: (chart) => {
                const ctx = chart.ctx;
                const xScale = chart.scales.x;
                const f0_kHz = results.f0 / 1000;
                const xPos = xScale.getPixelForValue(f0_kHz);
                
                ctx.save();
                ctx.strokeStyle = 'rgb(255, 99, 132)';
                ctx.lineWidth = 2;
                ctx.setLineDash([5, 5]);
                ctx.beginPath();
                ctx.moveTo(xPos, chart.chartArea.top);
                ctx.lineTo(xPos, chart.chartArea.bottom);
                ctx.stroke();
                ctx.setLineDash([]);
                
                // 라벨
                ctx.fillStyle = 'rgb(255, 99, 132)';
                ctx.font = 'bold 12px Arial';
                ctx.textAlign = 'center';
                ctx.fillText(`f₀ = ${f0_kHz.toFixed(2)} kHz`, xPos, chart.chartArea.top - 5);
                ctx.restore();
            }
        }]
    });
    
    // 에너지 그래프 숨기기
    energyGraphContainer.style.display = 'none';
    
    const info = `
        <div class="info-item"><strong>공진 주파수 (f₀):</strong> ${(results.f0 / 1000).toFixed(3)} kHz</div>
        <div class="info-item"><strong>대역폭 (Δf):</strong> ${(results.deltaF / 1000).toFixed(3)} kHz</div>
        <div class="info-item"><strong>Q-factor:</strong> ${results.Q.toFixed(3)}</div>
    `;
    displayInfo(info);
}

// ============================================================================
// 임피던스 계산기 계산 및 시각화
// ============================================================================
function calculateImpedance(params) {
    const { R, L, C, fmin, fmax } = params;
    const numPoints = 1000;
    
    const frequency = [];
    const magnitude = [];
    const phase = [];
    
    for (let i = 0; i <= numPoints; i++) {
        const f = fmin * Math.pow(fmax / fmin, i / numPoints);
        const w = 2 * Math.PI * f;
        
        const X = w * L - 1 / (w * C);
        const Z_mag = Math.sqrt(R * R + X * X);
        const Z_phase = Math.atan2(X, R) * (180 / Math.PI);
        
        frequency.push(f);
        magnitude.push(Z_mag);
        phase.push(Z_phase);
    }
    
    return { frequency, magnitude, phase };
}

function visualizeImpedance(results, params) {
    const ctx = document.getElementById('responseChart').getContext('2d');
    
    if (chart) chart.destroy();
    
    // 주파수를 숫자로 유지 (로그 스케일용)
    const frequencyLabels = results.frequency.map(f => f / 1000);
    
    chart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: frequencyLabels,
            datasets: [
                {
                    label: '|Z| (Ω)',
                    data: results.magnitude,
                    borderColor: 'rgb(102, 126, 234)',
                    backgroundColor: 'rgba(102, 126, 234, 0.1)',
                    borderWidth: 2,
                    yAxisID: 'y',
                    fill: true,
                    pointRadius: 0
                },
                {
                    label: '위상 φ (deg)',
                    data: results.phase,
                    borderColor: 'rgb(255, 99, 132)',
                    backgroundColor: 'rgba(255, 99, 132, 0.1)',
                    borderWidth: 2,
                    yAxisID: 'y1',
                    fill: false,
                    pointRadius: 0
                }
            ]
        },
        options: {
            responsive: true,
            aspectRatio: 2,
            plugins: {
                title: {
                    display: true,
                    text: '임피던스 분석',
                    font: { size: 18, weight: 'bold' }
                },
                legend: { display: true, position: 'top' },
                tooltip: {
                    callbacks: {
                        title: function(context) {
                            return `주파수: ${context[0].label} kHz`;
                        }
                    }
                }
            },
            scales: {
                x: {
                    title: { display: true, text: '주파수 (kHz)', font: { size: 14, weight: 'bold' } },
                    type: 'logarithmic',
                    ticks: {
                        callback: function(value) {
                            return value.toFixed(1) + ' kHz';
                        }
                    }
                },
                y: {
                    type: 'linear',
                    position: 'left',
                    title: { display: true, text: '|Z| (Ω)', font: { size: 14, weight: 'bold' } }
                },
                y1: {
                    type: 'linear',
                    position: 'right',
                    title: { display: true, text: '위상 φ (deg)', font: { size: 14, weight: 'bold' } },
                    grid: { drawOnChartArea: false }
                }
            }
        }
    });
    
    // 에너지 그래프 숨기기
    energyGraphContainer.style.display = 'none';
    
    // 공진 주파수 계산
    const { R, L, C } = params;
    const f0 = 1 / (2 * Math.PI * Math.sqrt(L * C));
    const w0 = 2 * Math.PI * f0;
    const X_at_f0 = w0 * L - 1 / (w0 * C);
    const Z_at_f0 = Math.sqrt(R * R + X_at_f0 * X_at_f0);
    const phi_at_f0 = Math.atan2(X_at_f0, R) * (180 / Math.PI);
    
    const info = `
        <div class="info-item"><strong>공진 주파수 (f₀):</strong> ${(f0 / 1000).toFixed(3)} kHz</div>
        <div class="info-item"><strong>공진점 임피던스:</strong> ${Z_at_f0.toFixed(3)} Ω</div>
        <div class="info-item"><strong>공진점 위상:</strong> ${phi_at_f0.toFixed(3)}°</div>
    `;
    displayInfo(info);
}

// ============================================================================
// 공통 시각화 함수
// ============================================================================
function visualizeMainChart(xData, yData, yLabel, xLabel, title) {
    const ctx = document.getElementById('responseChart').getContext('2d');
    
    if (chart) chart.destroy();
    
    // 그라데이션 생성
    const gradient = ctx.createLinearGradient(0, 0, 0, 400);
    gradient.addColorStop(0, 'rgba(102, 126, 234, 0.3)');
    gradient.addColorStop(1, 'rgba(102, 126, 234, 0.05)');
    
    chart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: xData.map((x, i) => {
                if (currentCircuit === 'DIODE' || currentCircuit === 'IMPEDANCE' || currentCircuit === 'RESONANCE') {
                    return x.toFixed(2);
                }
                return (x * 1000).toFixed(2) + ' ms';
            }),
            datasets: [{
                label: yLabel,
                data: yData,
                borderColor: 'rgb(102, 126, 234)',
                backgroundColor: gradient,
                borderWidth: 3,
                fill: true,
                tension: 0.4,
                pointRadius: 0,
                pointHoverRadius: 6
            }]
        },
        options: {
            responsive: true,
            aspectRatio: 2,
            animation: {
                duration: 0  // 애니메이션은 수동으로 제어
            },
            plugins: {
                title: {
                    display: true,
                    text: title,
                    font: { size: 18, weight: 'bold' }
                },
                legend: { display: true, position: 'top' },
                tooltip: {
                    mode: 'index',
                    intersect: false,
                    backgroundColor: 'rgba(0, 0, 0, 0.8)',
                    padding: 10,
                    titleFont: { size: 14, weight: 'bold' },
                    bodyFont: { size: 13 }
                }
            },
            scales: {
                x: {
                    title: { display: true, text: xLabel, font: { size: 14, weight: 'bold' } },
                    ticks: { maxTicksLimit: 10 }
                },
                y: {
                    title: { display: true, text: yLabel, font: { size: 14, weight: 'bold' } },
                    beginAtZero: currentCircuit !== 'DIODE'
                }
            }
        }
    });
}

function visualizeEnergyChart(time, datasets, title, xLabel, yLabel) {
    const ctx = document.getElementById('energyChart').getContext('2d');
    
    if (energyChart) energyChart.destroy();
    
    energyChart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: time.map(t => (t * 1000).toFixed(2) + ' ms'),
            datasets: datasets.map(ds => ({
                label: ds.label,
                data: ds.data,
                borderColor: ds.color,
                backgroundColor: ds.color.replace('rgb', 'rgba').replace(')', ', 0.1)'),
                borderWidth: 2,
                fill: false,
                tension: 0.4,
                pointRadius: 0
            }))
        },
        options: {
            responsive: true,
            aspectRatio: 2,
            plugins: {
                title: {
                    display: true,
                    text: title,
                    font: { size: 16, weight: 'bold' }
                },
                legend: { display: true, position: 'top' }
            },
            scales: {
                x: {
                    title: { display: true, text: xLabel, font: { size: 14, weight: 'bold' } },
                    ticks: { maxTicksLimit: 10 }
                },
                y: {
                    title: { display: true, text: yLabel, font: { size: 14, weight: 'bold' } },
                    beginAtZero: true
                }
            }
        }
    });
    
    energyGraphContainer.style.display = 'block';
    document.getElementById('energyGraphTitle').textContent = '⚡ ' + title;
}

// ============================================================================
// 공식 표시 (MathJax)
// ============================================================================
function displayFormula(formula) {
    formulaContent.innerHTML = `$$${formula}$$`;
    formulaDisplay.style.display = 'block';
    
    // MathJax 렌더링
    if (window.MathJax) {
        MathJax.typesetPromise([formulaContent]).catch(err => {
            console.error('MathJax 렌더링 오류:', err);
        });
    }
}

// ============================================================================
// 결과 정보 표시
// ============================================================================
function displayInfo(html) {
    circuitInfoDiv.innerHTML = html;
}

function displayResults(results, params) {
    // 추가 계산 결과는 각 회로별 visualize 함수에서 처리
}

// ============================================================================
// LocalStorage 관리
// ============================================================================
function saveToLocalStorage() {
    const data = {
        mode: currentCircuit,
        parameters: {}
    };
    
    const config = circuitConfigs[currentCircuit];
    if (config) {
        config.inputs.forEach(input => {
            const element = document.getElementById(input.id);
            if (element) {
                data.parameters[input.id] = parseFloat(element.value) || input.value;
            }
        });
    }
    
    localStorage.setItem('circuitCalculatorData', JSON.stringify(data));
}

function loadFromLocalStorage() {
    const saved = localStorage.getItem('circuitCalculatorData');
    if (saved) {
        try {
            circuitData = JSON.parse(saved);
            currentCircuit = circuitData.mode || 'RC';
        } catch (e) {
            console.error('LocalStorage 로드 오류:', e);
        }
    }
}

// ============================================================================
// 테마 전환
// ============================================================================
function switchTheme(theme) {
    document.body.className = `theme-${theme}`;
    localStorage.setItem('circuitTheme', theme);
}

// 초기 테마 로드
const savedTheme = localStorage.getItem('circuitTheme') || 'lab';
const validTheme = (savedTheme === 'lab' || savedTheme === 'neon') ? savedTheme : 'lab';
switchTheme(validTheme);
document.querySelector(`[data-theme="${validTheme}"]`)?.classList.add('active');

// ============================================================================
// Tooltip 시스템
// ============================================================================
function showTooltip(e, text) {
    tooltip.textContent = text;
    tooltip.classList.add('show');
    updateTooltipPosition(e);
}

function hideTooltip() {
    tooltip.classList.remove('show');
}

function updateTooltipPosition(e) {
    const rect = e.target.getBoundingClientRect();
    tooltip.style.left = rect.left + rect.width / 2 - tooltip.offsetWidth / 2 + 'px';
    tooltip.style.top = rect.top - tooltip.offsetHeight - 10 + 'px';
}

// ============================================================================
// Randomize 함수
// ============================================================================
function randomizeParameters() {
    const config = circuitConfigs[currentCircuit];
    if (!config) return;
    
    config.inputs.forEach(input => {
        const element = document.getElementById(input.id);
        if (element && input.type !== 'select') {
            const min = parseFloat(input.min) || 0.0001;
            const max = parseFloat(input.max) || 1000;
            const randomValue = min + Math.random() * (max - min);
            element.value = randomValue;
            
            // Slider 동기화
            const slider = document.getElementById(input.id + '_slider');
            if (slider) {
                slider.value = randomValue;
                const valueDisplay = slider.nextElementSibling;
                if (valueDisplay) valueDisplay.textContent = formatValue(randomValue, input.id);
            }
        }
    });
    
    saveToLocalStorage();
    if (modes.sound) playClickSound();
}

// ============================================================================
// Quiz 모드
// ============================================================================
const quizQuestions = {
    RC: [
        {
            question: "RC 회로에서 시정수 τ는?",
            options: ["RC", "R/C", "C/R", "R+C"],
            answer: "RC"
        },
        {
            question: "커패시터의 최대 저장 에너지는?",
            options: ["0.5CV²", "CV²", "0.5CV", "CV"],
            answer: "0.5CV²"
        },
        {
            question: "RC 회로의 커패시터 전압은 시간에 따라 어떻게 변하나?",
            options: ["지수적으로 감소한다", "선형적으로 증가한다", "주기적으로 변한다", "항상 일정하다"],
            answer: "지수적으로 감소한다"
        }
    ],
    RL: [
        {
            question: "RL 회로의 시정수 τ는?",
            options: ["L/R", "R/L", "R×L", "R+L"],
            answer: "L/R"
        },
        {
            question: "인덕터에 저장되는 에너지는?",
            options: ["0.5LI²", "LI²", "L/I²", "0.5L/I²"],
            answer: "0.5LI²"
        },
        {
            question: "RL 회로에서 전류는 스위치가 닫히면 어떻게 변하나?",
            options: ["점점 증가한다", "즉시 최대가 된다", "감소한다", "변하지 않는다"],
            answer: "점점 증가한다"
        }
    ],
    RLC: [
        {
            question: "RLC 회로의 공진 주파수는?",
            options: ["1 / (2π√(LC))", "2π√(LC)", "1 / (LC)", "√(L/C)"],
            answer: "1 / (2π√(LC))"
        },
        {
            question: "저항이 커질수록 공진곡선의 폭은?",
            options: ["넓어진다", "좁아진다", "변하지 않는다", "무한대가 된다"],
            answer: "넓어진다"
        },
        {
            question: "RLC 회로에서 위상이 0도가 되는 조건은?",
            options: ["공진 주파수일 때", "전압=0일 때", "전류=0일 때", "L=C일 때"],
            answer: "공진 주파수일 때"
        }
    ],
    DIODE: [
        {
            question: "다이오드의 기본 동작은?",
            options: ["한쪽 방향으로만 전류 흐름", "양방향 전류 흐름", "전류 차단", "전류 증폭"],
            answer: "한쪽 방향으로만 전류 흐름"
        },
        {
            question: "다이오드의 문턱 전압은 실리콘 기준 약 얼마인가?",
            options: ["0.7V", "0.3V", "1.5V", "5V"],
            answer: "0.7V"
        },
        {
            question: "다이오드가 역방향 바이어스 상태일 때는?",
            options: ["전류가 거의 흐르지 않는다", "전류가 크게 흐른다", "전압이 감소한다", "전류가 증가한다"],
            answer: "전류가 거의 흐르지 않는다"
        }
    ],
    RESONANCE: [
        {
            question: "공진이 일어나는 조건은?",
            options: ["XL = XC", "XL > XC", "XL < XC", "R = 0"],
            answer: "XL = XC"
        },
        {
            question: "공진 주파수에서 임피던스는?",
            options: ["최소", "최대", "0", "무한대"],
            answer: "최소"
        },
        {
            question: "공진 회로는 주로 어디에 사용되는가?",
            options: ["주파수 선택", "전류 제한", "전력 증폭", "DC 변환"],
            answer: "주파수 선택"
        }
    ],
    IMPEDANCE: [
        {
            question: "저항이 4Ω, 리액턴스가 3Ω일 때 임피던스 크기는?",
            options: ["5Ω", "7Ω", "1Ω", "4.5Ω"],
            answer: "5Ω"
        },
        {
            question: "임피던스 Z는 복소수로 어떻게 표현되는가?",
            options: ["Z = R + jX", "Z = R - jX", "Z = RX", "Z = R/X"],
            answer: "Z = R + jX"
        },
        {
            question: "교류 회로에서 위상각 θ는 어떻게 구하는가?",
            options: ["tan⁻¹(X/R)", "tan(X/R)", "X/R", "R/X"],
            answer: "tan⁻¹(X/R)"
        }
    ]
};

let quizState = {
    currentIndex: 0,
    score: 0,
    totalQuestions: 0,
    questions: [],
    answeredQuestions: []
};

// 퀴즈 UI 복원 함수
function restoreQuizUI() {
    const quizContent = document.getElementById('quizContent');
    if (!quizContent) return;
    
    // 이미 필요한 요소들이 있는지 확인
    if (!document.getElementById('quizQuestion')) {
        quizContent.innerHTML = `
            <div class="quiz-question" id="quizQuestion"></div>
            <div class="quiz-options" id="quizOptions"></div>
            <button id="nextQuizBtn" class="btn-secondary" disabled>다음 문제</button>
        `;
        
        // 이벤트 리스너 재등록
        const nextBtn = document.getElementById('nextQuizBtn');
        if (nextBtn) {
            nextBtn.addEventListener('click', nextQuiz);
        }
    }
}

function initializeQuiz() {
    // UI 복원 확인
    restoreQuizUI();
    
    const questions = quizQuestions[currentCircuit];
    if (!questions || questions.length === 0) {
        const quizQuestion = document.getElementById('quizQuestion');
        if (quizQuestion) {
            quizQuestion.textContent = '이 회로 타입에는 퀴즈가 없습니다.';
        }
        return;
    }
    
    // 문제 섞기 (새로운 무작위 순서)
    quizState.questions = [...questions].sort(() => Math.random() - 0.5);
    quizState.totalQuestions = quizState.questions.length;
    quizState.currentIndex = 0;
    quizState.score = 0;
    quizState.answeredQuestions = [];
    
    displayQuiz();
}

function displayQuiz() {
    // 결과 영역이 있으면 제거
    const quizContent = document.getElementById('quizContent');
    const existingResults = quizContent.querySelector('.quiz-results');
    if (existingResults) {
        existingResults.remove();
    }
    
    // 퀴즈 UI 요소 가져오기
    const quizQuestion = document.getElementById('quizQuestion');
    const quizOptions = document.getElementById('quizOptions');
    const nextQuizBtn = document.getElementById('nextQuizBtn');
    
    // 요소가 없으면 재생성 (결과 화면에서 innerHTML이 교체된 경우 대비)
    if (!quizQuestion || !quizOptions || !nextQuizBtn) {
        restoreQuizUI();
        // 재귀 호출 방지를 위해 setTimeout 사용
        setTimeout(() => displayQuiz(), 0);
        return;
    }
    
    // 퀴즈 UI 표시
    quizQuestion.style.display = 'block';
    quizOptions.style.display = 'block';
    nextQuizBtn.style.display = 'inline-block';
    
    if (quizState.currentIndex >= quizState.questions.length) {
        showQuizResults();
        return;
    }
    
    const currentQuiz = quizState.questions[quizState.currentIndex];
    quizQuestion.textContent = currentQuiz.question;
    
    quizOptions.innerHTML = '';
    
    currentQuiz.options.forEach((option, idx) => {
        const optionElement = document.createElement('div');
        optionElement.className = 'quiz-option';
        optionElement.textContent = option;
        optionElement.addEventListener('click', () => checkQuizAnswer(idx, option));
        quizOptions.appendChild(optionElement);
    });
    
    // 다음 문제 버튼 업데이트
    if (quizState.currentIndex < quizState.questions.length - 1) {
        nextQuizBtn.textContent = '다음 문제';
    } else {
        nextQuizBtn.textContent = '결과 보기';
    }
    nextQuizBtn.disabled = true;
}

function checkQuizAnswer(selectedIdx, selectedAnswer) {
    const currentQuiz = quizState.questions[quizState.currentIndex];
    const options = document.querySelectorAll('.quiz-option');
    let isCorrect = false;
    
    options.forEach((opt, idx) => {
        opt.style.pointerEvents = 'none';
        
        if (currentQuiz.options[idx] === currentQuiz.answer) {
            // 정답
            opt.classList.add('correct');
            opt.style.backgroundColor = '#a7f3d0';
            opt.style.borderColor = '#10b981';
            isCorrect = (idx === selectedIdx);
        } else if (idx === selectedIdx && currentQuiz.options[idx] !== currentQuiz.answer) {
            // 오답
            opt.classList.add('incorrect');
            opt.style.backgroundColor = '#fecaca';
            opt.style.borderColor = '#ef4444';
        }
    });
    
    if (isCorrect) {
        quizState.score++;
        if (modes.sound) playSuccessSound();
    }
    
    quizState.answeredQuestions.push({
        question: currentQuiz.question,
        selected: selectedAnswer,
        correct: currentQuiz.answer,
        isCorrect: isCorrect
    });
    
    // 다음 문제 버튼 활성화
    document.getElementById('nextQuizBtn').disabled = false;
}

function showQuizResults() {
    const quizContent = document.getElementById('quizContent');
    const quizQuestion = document.getElementById('quizQuestion');
    const quizOptions = document.getElementById('quizOptions');
    const nextQuizBtn = document.getElementById('nextQuizBtn');
    const percentage = Math.round((quizState.score / quizState.totalQuestions) * 100);
    
    // 기존 퀴즈 UI 숨기기
    if (quizQuestion) quizQuestion.style.display = 'none';
    if (quizOptions) quizOptions.style.display = 'none';
    if (nextQuizBtn) nextQuizBtn.style.display = 'none';
    
    // 결과 영역이 이미 있으면 제거
    const existingResults = quizContent.querySelector('.quiz-results');
    if (existingResults) {
        existingResults.remove();
    }
    
    // 결과 영역 생성
    const resultsDiv = document.createElement('div');
    resultsDiv.className = 'quiz-results';
    resultsDiv.innerHTML = `
        <h3>퀴즈 결과</h3>
        <div class="quiz-score">
            <div class="score-value">${quizState.score} / ${quizState.totalQuestions}</div>
            <div class="score-percentage">${percentage}%</div>
        </div>
        <div class="quiz-summary">
            ${quizState.answeredQuestions.map((q, idx) => `
                <div class="quiz-result-item ${q.isCorrect ? 'correct' : 'incorrect'}">
                    <div class="result-question">${idx + 1}. ${q.question}</div>
                    <div class="result-answer ${q.isCorrect ? 'correct-text' : 'incorrect-text'}">
                        ${q.isCorrect ? '✓' : '✗'} 선택: ${q.selected} ${q.isCorrect ? '' : `(정답: ${q.correct})`}
                    </div>
                </div>
            `).join('')}
        </div>
        <button id="restartQuizBtn" class="btn-primary">다시 시작</button>
    `;
    
    quizContent.appendChild(resultsDiv);
    
    // 다시 시작 버튼 이벤트 (중복 방지)
    const restartBtn = document.getElementById('restartQuizBtn');
    if (restartBtn) {
        // 기존 이벤트 리스너 제거를 위해 새 버튼으로 교체
        const newRestartBtn = restartBtn.cloneNode(true);
        restartBtn.parentNode.replaceChild(newRestartBtn, restartBtn);
        
        newRestartBtn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            
            // 결과 영역 제거
            const resultsToRemove = quizContent.querySelector('.quiz-results');
            if (resultsToRemove) {
                resultsToRemove.remove();
            }
            
            // 원래 UI 요소 가져오기 (혹시 없으면 복원)
            let quizQuestion = document.getElementById('quizQuestion');
            let quizOptions = document.getElementById('quizOptions');
            let nextQuizBtn = document.getElementById('nextQuizBtn');
            
            if (!quizQuestion || !quizOptions || !nextQuizBtn) {
                restoreQuizUI();
                quizQuestion = document.getElementById('quizQuestion');
                quizOptions = document.getElementById('quizOptions');
                nextQuizBtn = document.getElementById('nextQuizBtn');
            }
            
            // 원래 UI 표시
            if (quizQuestion) quizQuestion.style.display = 'block';
            if (quizOptions) quizOptions.style.display = 'block';
            if (nextQuizBtn) nextQuizBtn.style.display = 'inline-block';
            
            // 새 퀴즈 시작 (문제 다시 섞기 및 상태 초기화)
            initializeQuiz();
        });
    }
}

function nextQuiz() {
    if (quizState.currentIndex < quizState.questions.length - 1) {
        quizState.currentIndex++;
        displayQuiz();
    } else {
        // 마지막 문제 완료 후 결과 보기
        showQuizResults();
    }
}


// ============================================================================
// Compare 모드
// ============================================================================
function saveForCompare() {
    const config = circuitConfigs[currentCircuit];
    if (!config) return;
    
    const parameters = {};
    config.inputs.forEach(input => {
        const element = document.getElementById(input.id);
        if (element) {
            parameters[input.id] = parseFloat(element.value);
        }
    });
    
    const results = config.calculate(parameters);
    savedCompareData = {
        circuit: currentCircuit,
        parameters,
        results,
        label: `${currentCircuit} (저장됨)`
    };
    
    updateCompareChart();
}

function clearCompare() {
    savedCompareData = null;
    if (compareChart) {
        compareChart.destroy();
        compareChart = null;
    }
}

function updateCompareChart() {
    if (!savedCompareData || !modes.compare) return;
    
    const config = circuitConfigs[currentCircuit];
    if (!config) return;
    
    const currentResults = circuitData.results;
    if (!currentResults) return;
    
    const ctx = document.getElementById('compareChart').getContext('2d');
    
    if (compareChart) compareChart.destroy();
    
    // 현재 회로와 저장된 회로 비교
    const datasets = [
        {
            label: `${currentCircuit} (현재)`,
            data: currentResults.response || currentResults.voltage || currentResults.current,
            borderColor: 'rgb(102, 126, 234)',
            borderWidth: 2,
            fill: false
        },
        {
            label: savedCompareData.label,
            data: savedCompareData.results.response || savedCompareData.results.voltage || savedCompareData.results.current,
            borderColor: 'rgb(255, 99, 132)',
            borderWidth: 2,
            fill: false
        }
    ];
    
    const labels = currentResults.time?.map(t => (t * 1000).toFixed(2) + ' ms') || [];
    
    compareChart = new Chart(ctx, {
        type: 'line',
        data: { labels, datasets },
        options: {
            responsive: true,
            aspectRatio: 2,
            plugins: {
                title: { display: true, text: '회로 비교' },
                legend: { display: true }
            }
        }
    });
}

// ============================================================================
// 소리 효과
// ============================================================================
let audioContext = null;

function initAudioContext() {
    if (!audioContext) {
        audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioContext.state === 'suspended') {
        audioContext.resume();
    }
}

function playClickSound() {
    if (!modes.sound) return;
    initAudioContext();
    if (!audioContext) return;
    
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    oscillator.frequency.value = 800;
    oscillator.type = 'sine';
    gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1);
    
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.1);
}

function playResonanceSound(frequency = 440) {
    if (!modes.sound) return;
    initAudioContext();
    if (!audioContext) return;
    
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    oscillator.frequency.value = frequency;
    oscillator.type = 'sine';
    gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
    
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.5);
}

function playSuccessSound() {
    if (!modes.sound) return;
    initAudioContext();
    if (!audioContext) return;
    
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    oscillator.frequency.setValueAtTime(523.25, audioContext.currentTime);
    oscillator.frequency.setValueAtTime(659.25, audioContext.currentTime + 0.1);
    oscillator.frequency.setValueAtTime(783.99, audioContext.currentTime + 0.2);
    oscillator.type = 'sine';
    gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
    
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.3);
}

// ============================================================================
// 결과 카드 표시 (카운터 애니메이션)
// ============================================================================
function displayResultCards(results, params) {
    if (!resultCards) return;
    
    resultCards.innerHTML = '';
    const cards = [];
    
    if (results.tau !== undefined) {
        cards.push({ label: '시정수 τ', value: results.tau, unit: 's', format: 'exponential' });
    }
    if (results.f0 !== undefined) {
        cards.push({ label: '공진 주파수 f₀', value: results.f0, unit: 'Hz', format: 'frequency' });
    }
    if (results.Q !== undefined) {
        cards.push({ label: 'Q-factor', value: results.Q, unit: '', format: 'fixed' });
    }
    if (results.maxEnergy !== undefined) {
        cards.push({ label: '최대 에너지', value: results.maxEnergy, unit: 'J', format: 'exponential' });
    }
    
    cards.forEach(card => {
        const div = document.createElement('div');
        div.className = 'result-card fade-in';
        div.innerHTML = `
            <div class="result-card-label">${card.label}</div>
            <div class="result-card-value" data-target="${card.value}">
                <span class="count-value">0</span><span class="result-card-unit">${card.unit}</span>
            </div>
        `;
        resultCards.appendChild(div);
        
        // 카운터 애니메이션
        const valueSpan = div.querySelector('.count-value');
        animateValue(valueSpan, 0, card.value, 1000, card.format);
    });
}

function animateValue(element, start, end, duration, format) {
    const startTime = performance.now();
    
    function update(currentTime) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const easeOutQuart = 1 - Math.pow(1 - progress, 4);
        const current = start + (end - start) * easeOutQuart;
        
        let displayValue;
        if (format === 'exponential') {
            displayValue = current.toExponential(2);
        } else if (format === 'frequency') {
            displayValue = (current / 1000).toFixed(2) + ' kHz';
        } else if (format === 'fixed') {
            displayValue = current.toFixed(3);
        } else {
            displayValue = current.toFixed(2);
        }
        
        element.textContent = displayValue;
        
        if (progress < 1) {
            requestAnimationFrame(update);
        }
    }
    
    requestAnimationFrame(update);
}

// 애니메이션 시각화
function visualizeWithAnimation(results, params, config, onComplete) {
    // 기존 애니메이션 취소
    if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
        animationFrameId = null;
    }
    
    const timeData = results.time || [];
    const totalPoints = timeData.length || 100;
    const maxTime = timeData.length > 0 ? timeData[timeData.length - 1] : 1;
    
    // 시간 단위 설정 (0.05초 단위로 업데이트)
    const animationDuration = 3000; // 총 애니메이션 시간 (ms)
    const frameInterval = 50; // 각 프레임 간격 (ms)
    const totalFrames = Math.floor(animationDuration / frameInterval);
    const timeStep = maxTime / totalFrames;
    
    let currentTime = 0;
    let currentIndex = 0;
    let lastUpdateTime = performance.now();
    
    const animate = (timestamp) => {
        // 프레임 레이트 제어
        if (timestamp - lastUpdateTime < frameInterval) {
            animationFrameId = requestAnimationFrame(animate);
            return;
        }
        lastUpdateTime = timestamp;
        
        // 현재 시간 업데이트
        currentTime += timeStep;
        
        if (currentTime >= maxTime) {
            // 애니메이션 완료 - 전체 데이터 표시
            config.visualize(results, params);
            if (onComplete) onComplete();
            animationFrameId = null;
            return;
        }
        
        // 현재 시간까지의 인덱스 찾기
        while (currentIndex < totalPoints && timeData[currentIndex] <= currentTime) {
            currentIndex++;
        }
        
        // 부분 데이터 생성
        const partialResults = { ...results };
        
        if (currentCircuit === 'RC') {
            partialResults.time = timeData.slice(0, currentIndex);
            partialResults.voltage = results.voltage?.slice(0, currentIndex) || [];
            partialResults.energy = results.energy?.slice(0, currentIndex) || [];
        } else if (currentCircuit === 'RL') {
            partialResults.time = timeData.slice(0, currentIndex);
            partialResults.current = results.current?.slice(0, currentIndex) || [];
            partialResults.energy = results.energy?.slice(0, currentIndex) || [];
        } else if (currentCircuit === 'RLC') {
            partialResults.time = timeData.slice(0, currentIndex);
            partialResults.voltage = results.voltage?.slice(0, currentIndex) || [];
            partialResults.current = results.current?.slice(0, currentIndex) || [];
            partialResults.energyC = results.energyC?.slice(0, currentIndex) || [];
            partialResults.energyL = results.energyL?.slice(0, currentIndex) || [];
            partialResults.energyTotal = results.energyTotal?.slice(0, currentIndex) || [];
        } else {
            // 다른 회로 타입들은 즉시 표시
            config.visualize(results, params);
            if (onComplete) onComplete();
            animationFrameId = null;
            return;
        }
        
        // 부분 그래프 업데이트
        config.visualize(partialResults, params);
        
        animationFrameId = requestAnimationFrame(animate);
    };
    
    // 초기 빈 그래프 생성
    const emptyResults = { ...results };
    if (currentCircuit === 'RC') {
        emptyResults.time = [];
        emptyResults.voltage = [];
        emptyResults.energy = [];
    } else if (currentCircuit === 'RL') {
        emptyResults.time = [];
        emptyResults.current = [];
        emptyResults.energy = [];
    } else if (currentCircuit === 'RLC') {
        emptyResults.time = [];
        emptyResults.voltage = [];
        emptyResults.current = [];
        emptyResults.energyC = [];
        emptyResults.energyL = [];
        emptyResults.energyTotal = [];
    }
    config.visualize(emptyResults, params);
    
    // 애니메이션 시작
    animationFrameId = requestAnimationFrame(animate);
}
