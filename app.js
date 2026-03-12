// Mock data loader for easy testing
function loadMockTask() {
    document.getElementById('taskPrompt').value = `You should spend about 40 minutes on this task.

Some people believe that university education should be free for everyone. Others think that students should pay for their higher education.

Discuss both these views and give your own opinion.

Write at least 250 words.`;
}

function loadMockEssay() {
    const mockEssay = `Nowadays, there are many discussion about whether university education should be free. Some people think government should pay it, but other people believe students must pay for themselves. In my opinion, I agree that education should be free because it is good for society.

On the one hand, free education can help poor students. Many clever students cannot go to university because their family don't have enough money. If university is free, everyone have equal chance to study. This is very important for fair society. Furthermore, when more people get high education, the country will become more richer and stronger.

On the other hand, some people argue that students should pay for university. They think universities need a lot of money to buy equipments and pay teachers' salary. If students don't pay, the government will have heavy tax burden. Also, if education is free, some students maybe lazy and don't study hard because they didn't pay any money.

In conclusion, although free university education cost a lot of government money, I still believe it is a good policy. It gives poor people a chance to change their life and makes the whole country better. Government should try to find money to support free education.`;
    
    const essayEl = document.getElementById('studentEssay');
    essayEl.value = mockEssay;
    updateWordCount(mockEssay);
}

function updateWordCount(text) {
    const words = text.trim().split(/\s+/).filter(word => word.length > 0);
    document.getElementById('wordCount').textContent = `${words.length} 个字`;
}

// Event Listeners
document.addEventListener('DOMContentLoaded', () => {
    const essayEl = document.getElementById('studentEssay');
    const gradeBtn = document.getElementById('gradeBtn');
    
    // Live word count
    essayEl.addEventListener('input', (e) => updateWordCount(e.target.value));
    
    // Submit handler
    gradeBtn.addEventListener('click', handleGradeSubmission);
});

async function handleGradeSubmission() {
    const taskPrompt = document.getElementById('taskPrompt').value.trim();
    const studentEssay = document.getElementById('studentEssay').value.trim();
    const gradeBtn = document.getElementById('gradeBtn');
    const errorAlert = document.getElementById('errorAlert');
    const errorText = document.getElementById('errorText');
    const resultsContainer = document.getElementById('resultsContainer');
    const emptyState = document.getElementById('emptyState');
    
    // Validation
    if (!taskPrompt || !studentEssay) {
        showError("请提供雅思题目和学生作文。");
        return;
    }
    
    // Clear previous errors and hide results
    errorAlert.classList.add('hidden');
    resultsContainer.classList.add('hidden');
    
    // Set loading state
    const originalBtnContent = gradeBtn.innerHTML;
    gradeBtn.innerHTML = '<span class="loader"></span> <span>AI 正在分析加载中...</span>';
    gradeBtn.disabled = true;
    gradeBtn.classList.add('opacity-80', 'cursor-not-allowed');
    
    try {
        // Prepare request
        const response = await fetch('http://localhost:5000/api/grade', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                task: taskPrompt,
                essay: studentEssay
            })
        });
        
        const data = await response.json();
        
        if (!response.ok) {
            throw new Error(data.error || '批改作文失败');
        }
        
        // Success: Render Data
        emptyState.classList.add('hidden');
        renderResults(data);
        resultsContainer.classList.remove('hidden');
        
    } catch (error) {
        console.error("Evaluation Error:", error);
        showError(error.message || "与服务器通信时发生意外错误，请检查网络。");
    } finally {
        // Reset loading state
        gradeBtn.innerHTML = originalBtnContent;
        gradeBtn.disabled = false;
        gradeBtn.classList.remove('opacity-80', 'cursor-not-allowed');
    }
}

function showError(msg) {
    const errorAlert = document.getElementById('errorAlert');
    const errorText = document.getElementById('errorText');
    errorText.textContent = msg;
    errorAlert.classList.remove('hidden');
}

function renderResults(data) {
    // 1. Overall & General Feedback
    const overallScore = data.overall_band || 0;
    document.getElementById('overallBand').textContent = overallScore.toFixed(1);
    document.getElementById('generalFeedback').textContent = data.general_feedback || "未提供考官点评。";
    
    // Animate Score Ring (stroke-dasharray is 301. Value = 301 - (301 * score / 9))
    const offset = 301 - (301 * (overallScore / 9.0));
    setTimeout(() => {
        document.getElementById('scoreRing').style.strokeDashoffset = offset;
    }, 100);

    // Color code overall score
    const ring = document.getElementById('scoreRing');
    const scoreText = document.getElementById('overallBand');
    if (overallScore >= 7.0) {
        ring.classList.replace('text-primary-500', 'text-green-500');
        scoreText.classList.replace('text-primary-600', 'text-green-600');
    } else if (overallScore >= 6.0) {
        ring.classList.replace('text-primary-500', 'text-blue-500');
        scoreText.classList.replace('text-primary-600', 'text-blue-600');
    } else {
        ring.classList.replace('text-primary-500', 'text-amber-500');
        scoreText.classList.replace('text-primary-600', 'text-amber-600');
    }
    
    // 2. Sub-scores
    const subs = data.sub_scores || {};
    // Map keys dynamically in case the LLM returned slightly different keys than expected
    const getScore = (keyPointers) => {
        for (let key of keyPointers) {
            if (subs[key] !== undefined) return parseFloat(subs[key]).toFixed(1);
        }
        return "N/A";
    };

    document.getElementById('scoreTR').textContent = getScore(['task_response', 'task_achievement', 'tr']);
    document.getElementById('scoreCC').textContent = getScore(['coherence_and_cohesion', 'coherence_cohesion', 'cc']);
    document.getElementById('scoreLR').textContent = getScore(['lexical_resource', 'lr']);
    document.getElementById('scoreGRA').textContent = getScore(['grammatical_range_and_accuracy', 'grammatical_range_accuracy', 'gra']);

    // 3. Improvement Advice
    const adviceList = document.getElementById('adviceList');
    adviceList.innerHTML = '';
    const advices = data.improvement_advice || [];
    if (advices.length > 0) {
        advices.forEach(advice => {
            const li = document.createElement('li');
            li.textContent = advice;
            adviceList.appendChild(li);
        });
    } else {
        adviceList.innerHTML = '<li class="text-slate-500 italic">未提供提分建议。</li>';
    }

    // 4. Corrections
    const correctionsList = document.getElementById('correctionsList');
    correctionsList.innerHTML = '';
    const corrections = data.corrections || [];
    
    if (corrections.length > 0) {
        corrections.forEach(corr => {
            const div = document.createElement('div');
            div.className = 'p-5 flex flex-col gap-3 hover:bg-slate-50 transition-colors';
            
            // Handle variations in key names
            const original = corr.original || corr.original_sentence || "N/A";
            const corrected = corr.corrected || corr.correction || "N/A";
            const reason = corr.explanation || "未提供纠错原因。";
            const errorType = corr.error_type ? `<span class="text-[10px] font-bold uppercase tracking-wider bg-rose-100 text-rose-700 px-2 py-0.5 rounded ml-2">${corr.error_type}</span>` : '';

            div.innerHTML = `
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    <div class="bg-red-50/50 p-3 rounded border border-red-100 relative">
                        <div class="absolute -top-2 left-3 bg-white px-1 text-xs font-semibold text-red-500 flex items-center"><i class="fa-solid fa-xmark mr-1"></i> 原文</div>
                        <p class="text-red-800 line-through decoration-red-300 mt-1">${original}</p>
                    </div>
                    <div class="bg-green-50/50 p-3 rounded border border-green-100 relative">
                        <div class="absolute -top-2 left-3 bg-white px-1 text-xs font-semibold text-green-600 flex items-center"><i class="fa-solid fa-check mr-1"></i> 修改后</div>
                        <p class="text-green-800 mt-1">${corrected}</p>
                    </div>
                </div>
                <div class="text-xs text-slate-600 bg-slate-50 p-3 rounded flex items-start gap-2 border border-slate-100">
                    <i class="fa-solid fa-circle-info text-slate-400 mt-0.5"></i>
                    <div>
                        <span class="font-medium text-slate-700">解释说明:</span> ${reason} ${errorType}
                    </div>
                </div>
            `;
            correctionsList.appendChild(div);
        });
    } else {
        correctionsList.innerHTML = '<div class="p-5 text-sm text-slate-500 text-center italic">考官没有提出具体的句子纠错建议。</div>';
    }
}
