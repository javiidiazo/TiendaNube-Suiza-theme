{# Tawk.to Live Chat — botón custom igual al de WhatsApp #}

{# Botón custom que reemplaza la burbuja nativa de Tawk.to #}
{# js-btn-fixed-bottom: el store.js ya maneja el offset del banner de cookies automáticamente #}
<button class="js-btn-fixed-bottom btn-tawk" aria-label="{{ 'Chat en vivo' | translate }}">
    {% include "snipplets/svg/comments.tpl" %}
</button>

<!--Start of Tawk.to Script-->
<script type="text/javascript">
var Tawk_API=Tawk_API||{}, Tawk_LoadStart=new Date();

Tawk_API.onLoad = function(){
    {# Ocultar la burbuja nativa — usamos nuestro botón custom #}
    Tawk_API.hideWidget();

    {# Al hacer click en nuestro botón, abre el chat #}
    var tawkBtn = document.querySelector('.btn-tawk');
    if (tawkBtn) {
        tawkBtn.addEventListener('click', function(){
            Tawk_API.maximize();
        });
    }
};

(function(){
var s1=document.createElement("script"),s0=document.getElementsByTagName("script")[0];
s1.async=true;
s1.src='https://embed.tawk.to/6724e7982480f5b4f59777a3/1ibk2hbsv';
s1.charset='UTF-8';
s1.setAttribute('crossorigin','*');
s0.parentNode.insertBefore(s1,s0);
})();
</script>
<!--End of Tawk.to Script-->
