from flask import Flask, render_template, request, redirect, flash, session
from db import *
import mysql.connector
import os
from werkzeug.security import generate_password_hash, check_password_hash
from config import *  # importando o arquivo config.py


#Acessar as variáveis
secret_key = SECRET_KEY   # variáveis do arquivo config.py
usuario_admin = USUARIO_ADMIN  # variáveis do arquivo config.py
senha_admin = SENHA_ADMIN   # variáveis do arquivo config.py


# Informa o tipo do app
app = Flask(__name__)
app.secret_key = secret_key

app.config['UPLOAD_FOLDER'] = os.path.join(app.root_path, 'static/uploads')


# Rota página inicial
@app.route('/')
def index():
    postagens = listar_post()
    return render_template('index.html', postagens=postagens)

# Rota do form de postagem
@app.route('/novopost', methods=['GET', 'POST'])
def novopost():
    if request.method == 'GET':
        return redirect('/')
    else:
        titulo = request.form['titulo'].strip()
        conteudo = request.form['conteudo'].strip()
        idUsuario = session['idUsuario']

        if not titulo or not conteudo:
            flash("Preencha todos os campos!")
            return redirect('/')

        post = adicionar_post(titulo, conteudo, idUsuario)
        
        if post:
            flash("Post realizado com sucesso!")
        else:
            flash("ERRO! Falha ao postar!")
    
        # Encaminhar para a rota da página inicial
        return redirect('/')


#Rota editar post
@app.route('/editarpost/<int:idPost>', methods=['GET', 'POST'])
def editarpost(idPost):
    if 'user' not in session and 'admin' not in session:
        return redirect('/')

        #checar a autoria da postagem 
    with conectar() as conexao: 
        cursor = conexao.cursor(dictionary=True)
        cursor .execute (f"SELECT idUsuario FROM post WHERE idPost = {idPost}")
        autor = cursor.fetchone()

        if not autor or autor['idUsuario'] != session['idUsuario']:
            print("Tentativa de edição não autorizada.")
            return redirect('/')


    if request.method == 'GET':
        try:
            with conectar () as conexao:
                cursor = conexao.cursor(dictionary=True)
                cursor.execute(f"SELECT * FROM post WHERE idPost = {idPost}")
                post = cursor.fetchone()
                postagens = listar_post()
            return render_template('index.html', postagens=postagens, post=post)
        except mysql.connector.Error as erro:
            print(f"ERRO DE BD! Erro: {erro}")
            flash("Postagem não encontrada!")
            return redirect('/')
        # Gravar as alterações
    if request.method == 'POST':
        # Obter os dados do formulário
        titulo = request.form['titulo'].strip()
        conteudo = request.form['conteudo'].strip()

        if not titulo or not conteudo:
            flash("Preencha todos os campos!")
            return redirect(f'/editarpost/{idPost}')

        sucesso = atualizar_post(titulo, conteudo, idPost)

        if sucesso:
            flash("Postagem atualizada com sucesso!")
        else:
            flash("Erro ao atualizar postagem!")
        return redirect('/')




# Rota para excluir post
@app.route('/excluirpost/<int:idPost>')
def excluir_post(idPost):
    if not session:
        print("Usuário não autorizado , prosseguindo com exclusão.")
        return redirect('/')

    try:
        with conectar () as conexao:
            cursor = conexao.cursor(dictionary=True)
            if "admin" not in session:
                cursor.execute(f"SELECT idUsuario FROM post WHERE idPost = {idPost}")
                autor_post = cursor.fetchone()

                if not  autor_post or autor_post ['idUsuario'] != session.get('idUsuario'):
                        print("Tentativa de exclusão não autorizada.")
                        return redirect('/')

            cursor.execute(f"DELETE FROM post WHERE idPost = {idPost}")
            conexao.commit()
            flash("Postagem excluída com sucesso!")

            if 'admin' in session:
                return redirect('/dashboard')  
            else:
                return redirect('/')
    
    except mysql.connector.Error as erro:
        conexao.rollback()
        print(f"ERRO DE BD! Erro: {erro}")
        flash("Erro ao excluir postagem!")
        return redirect('/')

@app.route('/login', methods=['GET', 'POST'])
def login():
    if request.method == 'GET':
        return render_template('login.html')
    elif request.method == 'POST':
        usuario = request.form['user'].lower().strip()
        senha = request.form['senha'].strip()
        print('Entrou na rota login com post')
        if not usuario or not senha:
            flash("Preencha todos os campos!")
            return redirect('/login')


        #1- Verificar se é admin
        if usuario == usuario_admin and senha == senha_admin:
            session['admin'] = True
            flash("Login realizado com sucesso!", "success") 
            return redirect('/dashboard')
        #2- Verificar se é usuário comum
        resultado, usuario_encontrado = verificar_usuario(usuario, senha)
        if resultado:
            if usuario_encontrado['ativo'] == 0:
                flash("Usuário inativo! Procure o administrador.", "error")
                return redirect('/login')
                
            if usuario_encontrado ['senha'] =='1234':
                idUsuario= usuario_encontrado['idUsuario']
                return render_template('nova_senha.html', idUsuario=idUsuario)
                flash("Login realizado com sucesso!", "success")

                
            session['idUsuario'] = usuario_encontrado['idUsuario']
            session['user'] = usuario_encontrado['user']
            session['foto'] = usuario_encontrado['foto']
            return redirect ('/')
        #3- Nenhum usuario ou ADMIN foram encontrados 
        else:
            flash("Usuário ou senha incorretos!") 
            return redirect('/login') 
        
        
#ÁREA ADMIN
@app.route('/dashboard')
def dashboard():
    if not session or "admin" not in session:
        return redirect('/')
    
    usuarios = listar_usuarios()
    posts = listar_post()
    total_posts, total_usuarios = totais()

    return render_template('dashboard.html', 
                                        usuarios=usuarios,
                                        posts=posts, 
                                        total_posts=total_posts, 
                                        total_usuarios=total_usuarios)

@app.route('/logout')
def logout():
    session.clear()
    return redirect('/')

# Rota de cadastro de usuário
@app.route('/cadastro', methods= ['GET', 'POST'])
def cadastro ():
    if request.method == 'GET':
        return render_template('cadastro.html')

    elif request.method == 'POST':
        nome = request.form ['nome'].strip()
        usuario = request.form ['usuario'].lower() .strip()
        senha = request.form ['senha'].strip()

        if not nome or not usuario or not senha:
            flash('Preencha todos os campos!')
            return redirect ('/cadastro')
    
    senha_hash = generate_password_hash(senha)


    foto = "placeholder.jpg" #foto padrão de perfil 
    resultado, erro = adicionar_usuario (nome, usuario, senha_hash, foto)

    if resultado:
        flash("Usuário cadastro com sucesso!")
        return redirect ('/login')
    else: 
        if erro.errno == 1062:
            flash("Usuário já existe! Escolha outro nome de usuário.")
        else:
            flash(f"Erro ao cadastrar usuário! Procure o suporte.")
        return redirect ('/cadastro')


#para alterar status do usuario
@app.route('/usuario/status/<int:id>')
def status_usuario(id):
    if 'admin' not in session:
        return redirect('/')
    
    sucesso = alterar_status(id)  
    if sucesso:
        flash("Status do usuário alterado com sucesso!")
    else:
        flash("Erro ao alterar status do usuário!")
        
    return redirect('/dashboard')

#Rota para excluir usuário
@app.route('/usuario/excluir/<int:idUsuario>')
def excluir_usuario(idUsuario):
    if 'admin' not in session:
        return redirect('/')

    sucesso = delete_usuario(idUsuario)
    if sucesso:
        flash("Usuário excluído com sucesso!")
    else:
        flash("Erro ao excluir usuário!")
    return redirect('/dashboard')


@app.route('/usuario/resetar/<int:id>')
def resetar_senha_usuario(id):
    if 'admin' not in session:
        return redirect('/')
    
    sucesso = resetar_senha(id)
    if sucesso:
        flash("Senha resetada para '1234'!")
    else:
        flash("Erro ao resetar senha!")
    
    return redirect('/dashboard')


@app.route('/usuario/nova_senha', methods=['GET','POST'])
def nova_senha():
    if 'idUsuario' not in session:
        return redirect('/')
    if request.method == 'GET':
        return render_template('nova_senha.html')

    if request.method == 'POST':
        senha = request.form['nova_senha'].strip()
        confirmacao = request.form['confirma_senha'].strip()

        if not senha or not confirmacao:
            flash("Preencha corretamente a senha!")
            return render_template('nova_senha.html')
        if senha != confirmacao:
            flash("As senhas não são iguais!")
            return render_template('nova_senha.html')
        if senha == "1234":
            flash("A nova senha não pode ser igual a '1234'!")
            return render_template('nova_senha.html')


        senha_hash = generate_password_hash(senha)
        idUsuario = session['idUsuario']
        sucesso = alterar_senha(senha_hash, idUsuario)
        if sucesso:
            flash("Senha alterada com sucesso!")
            if 'user' in session:
                return redirect('/perfil')
            
            return redirect('/login')
        else:
            flash("Erro ao alterar senha!")
            return render_template('nova_senha.html')
            

@app.route('/perfil', methods = ['GET', 'POST'])
def perfil():
    if 'user' not in session:
        return redirect('/')
    
    if request.method == 'GET':
        lista_usuarios = listar_usuarios()
        usuario = None
        for u in lista_usuarios:
            if u['idUsuario'] == session['idUsuario']:
                usuario = u
                break
    
        return render_template('perfil.html', 
                            nome=usuario['nome'],
                            user=usuario['user'],
                            foto=usuario['foto'])

    if request.method == 'POST':
        nome = request.form['nome'].strip()
        user = request.form['user'].strip()
        foto = request.files['foto']
        idUsuario = session ['idUsuario']
        nome_foto = ""

        if not nome or not user:
            flash("Os campos Nome e User não podem estar vazios!")
            return redirect('/perfil')
        if foto:
            if foto.filename == '':
                flash("Arquivo inválido!")
                return redirect ('/perfil')
            extensao = foto.filename.rsplit('.',1)[-1].lower()
            if extensao not in ('png', 'jpg', 'webp'):
                flash("Extensão inválida!")
                return redirect ('/perfil')
            if len(foto.read()) > 2 * 1024 * 1024:
                flash("Arquvo acima de 2MB não é aceito!")
                return redirect('/perfil')

            nome_foto = f"{idUsuario}.{extensao}"


    sucesso = editar_perfil(nome,user,nome_foto,idUsuario)

    if sucesso:
        if foto:
            foto.seek(0)
            foto.save(f"static/uploads/{nome_foto}")
            caminho_completo = os.path.join(app.config['UPLOAD_FOLDER'], nome_foto)
            foto.save(caminho_completo)
            flash("Dados alterados com sucesso!")
    else:
        flash("Erro ao alterar os dados!")

    return redirect('/perfil')





# ERRO 404
@app.errorhandler(404)
def pagina_nao_encontrada(error):
    return render_template('erro404.html'), 404 

# ERRO 500
@app.errorhandler(500)
def erro_interno(error):
    return render_template('erro500.html'), 500



if __name__ == '__main__':  
    app.run(debug=True)