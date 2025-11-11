class VocabularyTrainer {
    constructor() {
        this.lists = this.loadLists();
        this.activeListIds = new Set(); // ID активных списков для тестирования
        this.currentListId = null; // Текущий выбранный список для добавления слов
        this.currentQuestion = null;
        this.options = [];
        this.selectedOption = null;
        this.quizStarted = false;
        this.stats = { correct: 0, wrong: 0 };
        
        this.init();
    }

    init() {
        this.updateUI();
        this.displayLists();
        this.updateWordCount();
    }

    // Работа с LocalStorage
    loadLists() {
        const saved = localStorage.getItem('vocabularyLists');
        return saved ? JSON.parse(saved) : [];
    }

    saveLists() {
        localStorage.setItem('vocabularyLists', JSON.stringify(this.lists));
        this.updateUI();
    }

    // Управление списками
    createList(name) {
        if (!name.trim()) {
            alert('Пожалуйста, введите название списка');
            return;
        }

        const newList = {
            id: Date.now(),
            name: name.trim(),
            words: [],
            createdAt: new Date().toISOString()
        };

        this.lists.push(newList);
        this.saveLists();
        document.getElementById('newListName').value = '';
        
        // Автоматически выбираем новый список для добавления слов
        this.selectListForAdding(newList.id);
    }

    deleteList(listId) {
        if (confirm('Вы уверены, что хотите удалить этот список? Все слова будут потеряны.')) {
            this.lists = this.lists.filter(list => list.id !== listId);
            this.activeListIds.delete(listId);
            if (this.currentListId === listId) {
                this.currentListId = this.lists[0]?.id || null;
            }
            this.saveLists();
            this.resetQuiz();
        }
    }

    clearList(listId) {
        const list = this.lists.find(l => l.id === listId);
        if (list && confirm(`Очистить список "${list.name}"?`)) {
            list.words = [];
            this.saveLists();
        }
    }

    // Управление активными списками для тестирования
    toggleActiveList(listId) {
        if (this.activeListIds.has(listId)) {
            this.activeListIds.delete(listId);
        } else {
            this.activeListIds.add(listId);
        }
        this.updateUI();
        this.resetQuiz();
    }

    removeActiveList(listId) {
        this.activeListIds.delete(listId);
        this.updateUI();
        this.resetQuiz();
    }

    // Получение всех слов из активных списков
    getAllWordsFromActiveLists() {
        if (this.activeListIds.size === 0) return [];
        
        let allWords = [];
        this.lists.forEach(list => {
            if (this.activeListIds.has(list.id)) {
                allWords = allWords.concat(list.words.map(word => ({
                    ...word,
                    listName: list.name
                })));
            }
        });
        return allWords;
    }

    getTotalWordsCount() {
        return this.getAllWordsFromActiveLists().length;
    }

    // Управление словами
    addWord(en, ru) {
        if (!this.currentListId) {
            alert('Пожалуйста, сначала выберите список для добавления слов');
            return;
        }

        if (!en.trim() || !ru.trim()) {
            alert('Пожалуйста, заполните оба поля');
            return;
        }

        const list = this.lists.find(l => l.id === this.currentListId);
        if (list) {
            list.words.push({
                id: Date.now(),
                en: en.trim().toLowerCase(),
                ru: ru.trim().toLowerCase()
            });
            this.saveLists();
            
            // Очищаем поля ввода
            document.getElementById('enWord').value = '';
            document.getElementById('ruWord').value = '';
        }
    }

    deleteWord(listId, wordId) {
        const list = this.lists.find(l => l.id === listId);
        if (list) {
            list.words = list.words.filter(word => word.id !== wordId);
            this.saveLists();
        }
    }

    // Обновление интерфейса
    updateUI() {
        this.updateWordCount();
        this.updateSelectedListsInfo();
        this.updateCurrentListName();
        this.populateListSelect();
    }

    updateWordCount() {
        const totalWords = this.getTotalWordsCount();
        document.getElementById('wordCount').textContent = totalWords;
        
        const progress = totalWords > 0 ? Math.min(100, (totalWords / 50) * 100) : 0;
        document.getElementById('progressFill').style.width = progress + '%';
    }

    updateSelectedListsInfo() {
        const activeListsContainer = document.getElementById('activeLists');
        const selectedListsText = document.getElementById('selectedListsText');
        const totalWordsCount = document.getElementById('totalWordsCount');
        
        const totalWords = this.getTotalWordsCount();
        totalWordsCount.textContent = `${totalWords} слов`;
        
        if (this.activeListIds.size === 0) {
            selectedListsText.textContent = 'Не выбрано списков';
            activeListsContainer.innerHTML = '<div class="no-lists-message">Выберите списки для тестирования</div>';
            return;
        }

        const activeListNames = [];
        activeListsContainer.innerHTML = '';
        
        this.lists.forEach(list => {
            if (this.activeListIds.has(list.id)) {
                activeListNames.push(list.name);
                
                const tag = document.createElement('div');
                tag.className = 'active-list-tag';
                tag.innerHTML = `
                    ${list.name}
                    <button class="remove-list-btn" onclick="trainer.removeActiveList(${list.id})">×</button>
                `;
                activeListsContainer.appendChild(tag);
            }
        });
        
        selectedListsText.textContent = `Выбрано списков: ${activeListNames.join(', ')}`;
    }

    updateCurrentListName() {
        const currentList = this.lists.find(l => l.id === this.currentListId);
        document.getElementById('currentListName').textContent = currentList ? currentList.name : '-';
    }

    populateListSelect() {
        const select = document.getElementById('currentListSelect');
        select.innerHTML = '<option value="">Выберите список</option>';
        
        this.lists.forEach(list => {
            const option = document.createElement('option');
            option.value = list.id;
            option.textContent = `${list.name} (${list.words.length} слов)`;
            if (list.id === this.currentListId) {
                option.selected = true;
            }
            select.appendChild(option);
        });
    }

    selectListForAdding(listId) {
        this.currentListId = listId;
        this.updateUI();
        this.displayWordsList();
    }

    // Отображение списков и слов
    displayLists() {
        const allListsContainer = document.getElementById('allLists');
        
        if (this.lists.length === 0) {
            allListsContainer.innerHTML = `
                <div class="no-lists-message">
                    У вас пока нет списков слов. Создайте первый список чтобы начать!
                </div>
            `;
            return;
        }

        allListsContainer.innerHTML = '';
        this.lists.forEach(list => {
            const isActive = this.activeListIds.has(list.id);
            const listElement = document.createElement('div');
            listElement.className = `list-item ${isActive ? 'active' : ''}`;
            listElement.innerHTML = `
                <div class="list-info">
                    <div class="list-name">${list.name}</div>
                    <div class="list-stats">${list.words.length} слов · Создан ${new Date(list.createdAt).toLocaleDateString()}</div>
                </div>
                <div class="list-actions">
                    <button class="list-btn" onclick="trainer.toggleActiveList(${list.id})">
                        ${isActive ? '✓ Выбран' : 'Выбрать'}
                    </button>
                    <button class="list-btn" onclick="trainer.selectListForAdding(${list.id})">
                        Добавить слова
                    </button>
                    <button class="list-btn delete" onclick="trainer.deleteList(${list.id})">
                        Удалить
                    </button>
                </div>
            `;
            allListsContainer.appendChild(listElement);
        });
    }

    displayWordsList() {
        const wordsList = document.getElementById('wordsList');
        wordsList.innerHTML = '';

        if (!this.currentListId) {
            wordsList.innerHTML = '<div class="no-lists-message">Выберите список для просмотра слов</div>';
            return;
        }

        const currentList = this.lists.find(l => l.id === this.currentListId);
        if (!currentList || currentList.words.length === 0) {
            wordsList.innerHTML = '<div class="no-lists-message">В этом списке пока нет слов</div>';
            return;
        }

        currentList.words.forEach(word => {
            const wordElement = document.createElement('div');
            wordElement.className = 'word-item';
            wordElement.innerHTML = `
                <span class="word-en">${word.en}</span>
                <span class="word-ru">${word.ru}</span>
                <button class="delete-word" onclick="trainer.deleteWord(${currentList.id}, ${word.id})">×</button>
            `;
            wordsList.appendChild(wordElement);
        });
    }

    // Логика тестирования
    startQuiz() {
        const allWords = this.getAllWordsFromActiveLists();
        
        if (allWords.length < 4) {
            alert('Добавьте как минимум 4 слова в выбранные списки для начала тестирования');
            return;
        }

        this.quizStarted = true;
        this.stats = { correct: 0, wrong: 0 };
        this.updateStats();
        
        document.getElementById('startBtn').style.display = 'none';
        document.getElementById('nextBtn').style.display = 'inline-block';
        
        this.nextQuestion();
    }

    nextQuestion() {
        if (!this.quizStarted) return;

        this.selectedOption = null;
        this.generateQuestion();
        this.displayQuestion();
    }

    generateQuestion() {
        const allWords = this.getAllWordsFromActiveLists();
        if (allWords.length === 0) return;

        // Выбираем случайное слово из всех активных списков
        this.currentQuestion = allWords[Math.floor(Math.random() * allWords.length)];
        
        // Создаем варианты ответов
        this.options = [this.currentQuestion.en];
        
        // Добавляем 3 случайных неправильных варианта из всех активных списков
        while (this.options.length < 4) {
            const randomWord = allWords[Math.floor(Math.random() * allWords.length)].en;
            if (!this.options.includes(randomWord)) {
                this.options.push(randomWord);
            }
        }
        
        // Перемешиваем варианты
        this.options.sort(() => Math.random() - 0.5);
    }

    displayQuestion() {
        if (!this.currentQuestion) return;
        
        document.getElementById('question').textContent = this.currentQuestion.ru;
        
        const optionsContainer = document.getElementById('options');
        optionsContainer.innerHTML = '';
        
        this.options.forEach((option, index) => {
            const optionElement = document.createElement('div');
            optionElement.className = 'option';
            optionElement.textContent = option;
            optionElement.onclick = () => this.selectOption(index);
            optionsContainer.appendChild(optionElement);
        });
    }

    selectOption(optionIndex) {
        if (this.selectedOption !== null || !this.currentQuestion) return;
        
        this.selectedOption = optionIndex;
        const selectedOption = this.options[optionIndex];
        const isCorrect = selectedOption === this.currentQuestion.en;
        
        // Подсветка результатов
        const optionElements = document.querySelectorAll('.option');
        optionElements.forEach((element, index) => {
            if (this.options[index] === this.currentQuestion.en) {
                element.classList.add('correct');
            } else if (index === optionIndex) {
                element.classList.add('wrong');
            }
            element.style.pointerEvents = 'none';
        });
        
        // Обновление статистики
        if (isCorrect) {
            this.stats.correct++;
        } else {
            this.stats.wrong++;
        }
        this.updateStats();
    }

    updateStats() {
        document.getElementById('correctCount').textContent = this.stats.correct;
        document.getElementById('wrongCount').textContent = this.stats.wrong;
    }

    resetQuiz() {
        this.quizStarted = false;
        this.selectedOption = null;
        document.getElementById('startBtn').style.display = 'inline-block';
        document.getElementById('nextBtn').style.display = 'none';
        
        const totalWords = this.getTotalWordsCount();
        if (totalWords > 0) {
            document.getElementById('question').textContent = 'Готовы начать тестирование?';
        } else {
            document.getElementById('question').textContent = 'Выберите списки для начала тестирования';
        }
        
        document.getElementById('options').innerHTML = `
            <div class="option" onclick="selectOption(0)"></div>
            <div class="option" onclick="selectOption(1)"></div>
            <div class="option" onclick="selectOption(2)"></div>
            <div class="option" onclick="selectOption(3)"></div>
        `;
    }
}

// Глобальные функции для HTML
const trainer = new VocabularyTrainer();

function createNewList() {
    const listName = document.getElementById('newListName').value;
    trainer.createList(listName);
}

function addWord() {
    const enWord = document.getElementById('enWord').value;
    const ruWord = document.getElementById('ruWord').value;
    trainer.addWord(enWord, ruWord);
}

function startQuiz() {
    trainer.startQuiz();
}

function nextQuestion() {
    trainer.nextQuestion();
}

function selectOption(index) {
    trainer.selectOption(index);
}

function clearCurrentList() {
    if (trainer.currentListId) {
        trainer.clearList(trainer.currentListId);
    }
}

// Обработчики событий
document.getElementById('currentListSelect').addEventListener('change', function(e) {
    trainer.selectListForAdding(parseInt(e.target.value));
});

document.getElementById('enWord').addEventListener('keypress', function(e) {
    if (e.key === 'Enter') {
        document.getElementById('ruWord').focus();
    }
});

document.getElementById('ruWord').addEventListener('keypress', function(e) {
    if (e.key === 'Enter') {
        addWord();
    }
});

document.getElementById('newListName').addEventListener('keypress', function(e) {
    if (e.key === 'Enter') {
        createNewList();
    }
});