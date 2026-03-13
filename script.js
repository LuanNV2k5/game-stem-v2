/* script.js */
document.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('game-canvas');
    const toolPanel = document.getElementById('tool-panel');
    const colorPalette = document.getElementById('color-palette');
    const shapeTools = document.getElementById('shape-tools');
    
    let selectedShape = null;
    let isDragging = false;
    let startX, startY;
    let history = [];

    // Colors list
    const colors = [
        '#ff0000', '#0000ff', '#00ff00', '#ffff00', '#ffa500', 
        '#800080', '#ffc0cb', '#8b4513', '#000000', '#ffffff', 
        '#808080', '#00ffff'
    ];

    // Initialize Color Palette
    colors.forEach(color => {
        const btn = document.createElement('div');
        btn.className = 'color-btn m-1';
        btn.style.backgroundColor = color;
        btn.onclick = () => changeColor(color);
        colorPalette.appendChild(btn);
    });

    // Drag and Drop from Sidebar
    const shapeItems = document.querySelectorAll('.shape-item');
    shapeItems.forEach(item => {
        item.addEventListener('dragstart', (e) => {
            e.dataTransfer.setData('shapeType', item.dataset.type);
        });
    });

    canvas.addEventListener('dragover', (e) => {
        e.preventDefault();
    });

    canvas.addEventListener('drop', (e) => {
        e.preventDefault();
        const shapeType = e.dataTransfer.getData('shapeType');
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        
        createShape(shapeType, x, y);
    });

    function createShape(type, x, y) {
        saveState();
        const shape = document.createElement('div');
        shape.className = `placed-shape shape-${type}`;
        shape.dataset.type = type;
        
        // Default sizes
        let width = 60, height = 60;
        if (type === 'rect') width = 100;
        if (type === 'triangle') {
            width = 60; height = 60;
        }

        shape.style.width = width + 'px';
        shape.style.height = height + 'px';
        shape.style.left = (x - width/2) + 'px';
        shape.style.top = (y - height/2) + 'px';
        shape.style.backgroundColor = '#3498db';
        shape.style.transform = 'rotate(0deg)';

        if (type === 'triangle') {
            shape.style.borderBottomColor = '#3498db';
        }

        shape.addEventListener('mousedown', selectShape);
        canvas.appendChild(shape);
        canvas.classList.add('has-shapes');
        
        // Auto select new shape
        const event = { target: shape, stopPropagation: () => {} };
        selectShape(event);
    }

    function selectShape(e) {
        e.stopPropagation();
        if (selectedShape) selectedShape.classList.remove('selected');
        
        selectedShape = e.target;
        selectedShape.classList.add('selected');
        
        // Show tools
        toolPanel.classList.remove('d-none');
        
        // Drag logic
        isDragging = true;
        const rect = selectedShape.getBoundingClientRect();
        startX = e.clientX - rect.left;
        startY = e.clientY - rect.top;
    }

    document.addEventListener('mousemove', (e) => {
        if (isDragging && selectedShape) {
            const canvasRect = canvas.getBoundingClientRect();
            let x = e.clientX - canvasRect.left - startX;
            let y = e.clientY - canvasRect.top - startY;

            // Boundary check
            x = Math.max(0, Math.min(x, canvasRect.width - selectedShape.offsetWidth));
            y = Math.max(0, Math.min(y, canvasRect.height - selectedShape.offsetHeight));

            selectedShape.style.left = x + 'px';
            selectedShape.style.top = y + 'px';
        }
    });

    document.addEventListener('mouseup', () => {
        isDragging = false;
    });

    canvas.addEventListener('mousedown', () => {
        if (selectedShape) {
            selectedShape.classList.remove('selected');
            selectedShape = null;
            toolPanel.classList.add('d-none');
        }
    });

    // Tool Functions
    window.changeColor = (color) => {
        if (selectedShape) {
            saveState();
            if (selectedShape.dataset.type === 'triangle') {
                selectedShape.style.borderBottomColor = color;
            } else {
                selectedShape.style.backgroundColor = color;
            }
        }
    };

    window.rotateShape = (deg) => {
        if (selectedShape) {
            saveState();
            const currentRotation = parseInt(selectedShape.style.transform.replace('rotate(', '').replace('deg)', '')) || 0;
            selectedShape.style.transform = `rotate(${currentRotation + deg}deg)`;
        }
    };

    window.resizeShape = (factor) => {
        if (selectedShape) {
            saveState();
            const currentWidth = parseInt(selectedShape.style.width);
            const currentHeight = parseInt(selectedShape.style.height);
            
            const newWidth = currentWidth + factor;
            const newHeight = currentHeight + factor;

            if (newWidth > 20 && newWidth < 400) {
                selectedShape.style.width = newWidth + 'px';
                selectedShape.style.height = newHeight + 'px';
                
                if (selectedShape.dataset.type === 'triangle') {
                    selectedShape.style.borderLeftWidth = (newWidth/2) + 'px';
                    selectedShape.style.borderRightWidth = (newWidth/2) + 'px';
                    selectedShape.style.borderBottomWidth = newHeight + 'px';
                }
            }
        }
    };

    window.deleteShape = () => {
        if (selectedShape) {
            saveState();
            selectedShape.remove();
            selectedShape = null;
            toolPanel.classList.add('d-none');
            if (canvas.children.length === 0) {
                canvas.classList.remove('has-shapes');
            }
        }
    };

    window.resetGame = () => {
        if (confirm('Bạn có muốn xóa hết hình để chơi lại không?')) {
            saveState();
            canvas.innerHTML = '';
            canvas.classList.remove('has-shapes');
            selectedShape = null;
            toolPanel.classList.add('d-none');
        }
    };

    window.undo = () => {
        if (history.length > 0) {
            const lastState = history.pop();
            canvas.innerHTML = lastState;
            
            // Re-attach events to restored shapes
            const shapes = canvas.querySelectorAll('.placed-shape');
            shapes.forEach(s => {
                s.addEventListener('mousedown', selectShape);
            });
            
            if (shapes.length === 0) canvas.classList.remove('has-shapes');
            else canvas.classList.add('has-shapes');
            
            selectedShape = null;
            toolPanel.classList.add('d-none');
        }
    };

    window.finishGame = () => {
        const shapes = canvas.querySelectorAll('.placed-shape');
        const counts = {
            circle: 0,
            square: 0,
            rect: 0,
            triangle: 0
        };

        shapes.forEach(s => {
            const type = s.dataset.type;
            if (counts[type] !== undefined) counts[type]++;
        });

        const resultsContainer = document.getElementById('summary-results');
        resultsContainer.innerHTML = '';

        const labels = {
            circle: { name: 'Hình Tròn', icon: 'circle' },
            square: { name: 'Hình Vuông', icon: 'square' },
            rect: { name: 'Chữ Nhật', icon: 'rectangle-horizontal' },
            triangle: { name: 'Tam Giác', icon: 'triangle' }
        };

        Object.keys(counts).forEach(key => {
            const col = document.createElement('div');
            col.className = 'col-6';
            col.innerHTML = `
                <div class="result-item">
                    <i data-lucide="${labels[key].icon}" class="mb-1" style="color: #3498db" size="24"></i>
                    <div class="fw-bold h5 mb-0">${counts[key]}</div>
                    <div class="x-small text-muted">${labels[key].name}</div>
                </div>
            `;
            resultsContainer.appendChild(col);
        });

        // Re-initialize icons in modal
        lucide.createIcons();

        // Show modal
        const modal = new bootstrap.Modal(document.getElementById('summaryModal'));
        modal.show();
    };

    window.saveImage = () => {
        alert('Tính năng lưu sản phẩm: Bạn có thể chụp ảnh màn hình để lưu lại tác phẩm của mình nhé!');
    };

    function saveState() {
        if (history.length > 20) history.shift();
        history.push(canvas.innerHTML);
    }
});
