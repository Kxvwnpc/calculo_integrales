let integralType = 2;
let currentInput = null;

function setIntegralType(type) {
    integralType = type;
    const buttons = document.querySelectorAll('.type-btn');
    buttons.forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');
    renderIntegralDisplay();
}

function renderIntegralDisplay() {
    const display = document.getElementById('integralDisplay');
    let html = '<div class="integral-container">';
    
    const variables = integralType === 2 ? ['x', 'y'] : ['x', 'y', 'z'];
    
    for (let i = 0; i < integralType; i++) {
        html += `
            <div class="integral-symbol">
                <input type="text" class="limit-input" id="upper${i}" placeholder="b${i+1}" 
                       onfocus="currentInput=this">
                <div class="integral-sign">∫</div>
                <input type="text" class="limit-input" id="lower${i}" placeholder="a${i+1}"
                       onfocus="currentInput=this">
            </div>
        `;
    }
    
    html += '<input type="text" class="function-input" id="function" placeholder="f(x,y,z)" onfocus="currentInput=this">';
    
    for (let i = 0; i < integralType; i++) {
        html += `<span class="differential">d${variables[i]}</span>`;
    }
    
    html += '</div>';
    html += '<div style="text-align: center; margin-top: 10px; color: #666; font-size: 14px;">';
    html += 'Orden: ';
    for (let i = 0; i < integralType; i++) {
        html += `∫ d${variables[i]}${i < integralType - 1 ? ' → ' : ''}`;
    }
    html += '</div>';
    display.innerHTML = html;
}

function insertSymbol(symbol) {
    if (!currentInput) {
        currentInput = document.getElementById('function');
    }
    
    const start = currentInput.selectionStart;
    const end = currentInput.selectionEnd;
    const text = currentInput.value;
    
    let insertion = symbol;
    let cursorOffset = symbol.length;
    
    if (symbol === 'sqrt()' || symbol === 'sin()' || symbol === 'cos()' || 
        symbol === 'tan()' || symbol === 'exp()' || symbol === 'log()') {
        cursorOffset = symbol.length - 1;
    } else if (symbol === '()') {
        insertion = '()';
        cursorOffset = 1;
    }
    
    currentInput.value = text.substring(0, start) + insertion + text.substring(end);
    currentInput.focus();
    currentInput.setSelectionRange(start + cursorOffset, start + cursorOffset);
}

function calculateIntegral() {
    const resultDiv = document.getElementById('result');
    resultDiv.innerHTML = '<div class="loading">⚙️ Calculando integral...</div>';
    
    setTimeout(() => {
        try {
            const functionInput = document.getElementById('function').value;
            
            if (!functionInput) {
                throw new Error('Por favor ingrese una función');
            }
            
            const limits = [];
            for (let i = 0; i < integralType; i++) {
                const lower = document.getElementById(`lower${i}`).value;
                const upper = document.getElementById(`upper${i}`).value;
                
                if (!lower || !upper) {
                    throw new Error(`Por favor ingrese los límites para la integral ${i + 1}`);
                }
                
                limits.push({
                    lower: lower,
                    upper: upper
                });
            }
            
            const result = numericalIntegration(functionInput, limits);
            
            displayResult(functionInput, limits, result);
            
        } catch (error) {
            displayError(error.message);
        }
    }, 500);
}

function numericalIntegration(func, limits) {
    const n = 30;
    
    function parseExpression(expr) {
        expr = expr.trim();
        // Reemplazar multiplicación implícita (ej: xy -> x*y, 2x -> 2*x)
        expr = expr.replace(/([0-9])([xyz])/g, '$1*$2');
        expr = expr.replace(/([xyz])([xyz])/g, '$1*$2');
        
        return expr.replace(/\^/g, '**')
                  .replace(/sqrt/g, 'Math.sqrt')
                  .replace(/sin/g, 'Math.sin')
                  .replace(/cos/g, 'Math.cos')
                  .replace(/tan/g, 'Math.tan')
                  .replace(/exp/g, 'Math.exp')
                  .replace(/log/g, 'Math.log');
    }
    
    const parsedFunc = parseExpression(func);
    
    if (integralType === 2) {
        let totalSum = 0;
        
        // Límites externos (x)
        const xLower = parseFloat(limits[1].lower) || 0;
        const xUpper = parseFloat(limits[1].upper) || 1;
        const hx = (xUpper - xLower) / n;
        
        for (let i = 0; i < n; i++) {
            const x = xLower + (i + 0.5) * hx;
            let innerSum = 0;
            
            // Límites internos (y) - pueden depender de x
            let yLower, yUpper;
            try {
                yLower = eval(parseExpression(limits[0].lower));
                yUpper = eval(parseExpression(limits[0].upper));
            } catch(e) {
                yLower = parseFloat(limits[0].lower) || 0;
                yUpper = parseFloat(limits[0].upper) || 1;
            }
            
            if (isNaN(yLower) || isNaN(yUpper) || yUpper < yLower) continue;
            
            const hy = (yUpper - yLower) / n;
            
            for (let j = 0; j < n; j++) {
                const y = yLower + (j + 0.5) * hy;
                try {
                    const value = eval(parsedFunc);
                    if (!isNaN(value)) {
                        innerSum += value;
                    }
                } catch (e) {
                    continue;
                }
            }
            totalSum += innerSum * hy;
        }
        return totalSum * hx;
        
    } else {
        let totalSum = 0;
        
        // Primer integral (más externa) - dx
        const xLower = parseFloat(limits[0].lower) || 0;
        const xUpper = parseFloat(limits[0].upper) || 1;
        const hx = (xUpper - xLower) / n;
        
        for (let i = 0; i < n; i++) {
            const x = xLower + (i + 0.5) * hx;
            let middleSum = 0;
            
            // Segunda integral - dy (puede depender de x)
            let yLower, yUpper;
            try {
                yLower = eval(parseExpression(limits[1].lower));
                yUpper = eval(parseExpression(limits[1].upper));
            } catch(e) {
                yLower = parseFloat(limits[1].lower) || 0;
                yUpper = parseFloat(limits[1].upper) || 1;
            }
            
            if (isNaN(yLower) || isNaN(yUpper) || yUpper < yLower) continue;
            
            const hy = (yUpper - yLower) / n;
            
            for (let j = 0; j < n; j++) {
                const y = yLower + (j + 0.5) * hy;
                let innerSum = 0;
                
                // Tercera integral (más interna) - dz (puede depender de x,y)
                let zLower, zUpper;
                try {
                    zLower = eval(parseExpression(limits[2].lower));
                    zUpper = eval(parseExpression(limits[2].upper));
                } catch(e) {
                    zLower = parseFloat(limits[2].lower) || 0;
                    zUpper = parseFloat(limits[2].upper) || 1;
                }
                
                if (isNaN(zLower) || isNaN(zUpper) || zUpper < zLower) continue;
                
                const hz = (zUpper - zLower) / n;
                
                for (let k = 0; k < n; k++) {
                    const z = zLower + (k + 0.5) * hz;
                    try {
                        const value = eval(parsedFunc);
                        if (!isNaN(value)) {
                            innerSum += value;
                        }
                    } catch (e) {
                        continue;
                    }
                }
                middleSum += innerSum * hz;
            }
            totalSum += middleSum * hy;
        }
        return totalSum * hx;
    }
}

function displayResult(func, limits, result) {
    const resultDiv = document.getElementById('result');
    
    let limitsText = '';
    const variables = integralType === 2 ? ['y', 'x'] : ['z', 'y', 'x'];
    
    for (let i = 0; i < integralType; i++) {
        limitsText += `<div class="step">
            <strong>Límites de integración para d${variables[i]}:</strong> 
            [${limits[i].lower}, ${limits[i].upper}]
        </div>`;
    }
    
    resultDiv.innerHTML = `
        <div class="result">
            <h3>✨ Resultado</h3>
            <div><strong>Función:</strong> ${func}</div>
            <div class="steps">
                ${limitsText}
            </div>
            <div class="result-value">
                Resultado ≈ ${result.toFixed(6)}
            </div>
            <div style="margin-top: 15px; font-size: 14px; color: #666;">
                * Calculado usando integración numérica (Método del punto medio)
            </div>
        </div>
    `;
}

function displayError(message) {
    const resultDiv = document.getElementById('result');
    resultDiv.innerHTML = `
        <div class="result error">
            <h3>❌ Error</h3>
            <div class="result-value">${message}</div>
        </div>
    `;
}

renderIntegralDisplay();